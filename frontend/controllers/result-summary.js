import { resultSummary } from "../result-state.js";
import { state, api, toast } from "./core.js";
import { applyJobDetail } from "./jobs.js";
import { product, loadProduct } from "./library.js";

const DRAFT_PREFIX = "gromacs-organization-draft-v1:";
const drafts = new Map();
const loadedDrafts = new Set();
let organizationId = null;
let currentOrganization = null;
let savingJobId = null;
let summaryKey = "";
let summaryGeneration = 0;

function organizationValues(job) {
  return { project: job.project || "", tags: (job.tags || []).join(", "), notes: job.notes || "", pinned: Boolean(job.pinned) };
}

function readOrganizationForm() {
  return { project: document.querySelector("#job-project").value, tags: document.querySelector("#job-tags").value,
    notes: document.querySelector("#job-notes").value, pinned: document.querySelector("#job-pinned").checked };
}

function organizationPayload(values) {
  return { project: values.project.trim(), tags: [...new Set(values.tags.split(/[,，]/).map(tag => tag.trim()).filter(Boolean))],
    notes: values.notes.trim(), pinned: values.pinned };
}

function sameOrganization(left, right) {
  return JSON.stringify(organizationPayload(left)) === JSON.stringify(organizationPayload(right));
}

function validDraftValues(values) {
  return values && typeof values.project === "string" && typeof values.tags === "string"
    && typeof values.notes === "string" && typeof values.pinned === "boolean";
}

function loadDraft(jobId) {
  if (loadedDrafts.has(jobId)) return;
  loadedDrafts.add(jobId);
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_PREFIX + jobId) || "null");
    if (draft?.version === 1 && draft.jobId === jobId && validDraftValues(draft.values) && validDraftValues(draft.base)) {
      drafts.set(jobId, { ...draft, persisted: true });
    }
  } catch { /* Unavailable storage or an old, malformed draft must not block the form. */ }
}

function saveDraft(jobId, values, base) {
  const draft = { version: 1, jobId, values, base, persisted: false };
  drafts.set(jobId, draft);
  try {
    localStorage.setItem(DRAFT_PREFIX + jobId, JSON.stringify(draft));
    draft.persisted = true;
  } catch { /* Keep the in-memory draft and make the storage failure visible. */ }
}

function discardDraft(jobId) {
  drafts.delete(jobId);
  try { localStorage.removeItem(DRAFT_PREFIX + jobId); } catch { /* A matching saved draft is discarded when next restored. */ }
}

function renderDraftStatus() {
  const draft = drafts.get(organizationId);
  const status = document.querySelector("#organization-draft-status");
  if (!status) return;
  status.textContent = draft
    ? `未保存 · ${draft.persisted ? "本机草稿已保留，可切换任务或刷新后继续编辑" : "本机存储不可用，草稿仅在当前页面保留，请及时保存"}${currentOrganization && !sameOrganization(draft.base, currentOrganization) ? "；服务器记录已有更新，请核对后保存" : ""}`
    : savingJobId === organizationId && organizationId ? "正在保存实验记录…" : "";
  status.hidden = !status.textContent;
  const summary = document.querySelector("#organization-summary");
  if (currentOrganization) summary.textContent = [currentOrganization.pinned ? "已置顶" : "", currentOrganization.project || "未归入项目",
    ...organizationPayload(currentOrganization).tags, draft ? "未保存" : "编辑实验记录"].filter(Boolean).join(" · ");
}

export function bindResultSummary() {
  const form = document.querySelector("#organization-form");
  form.addEventListener("input", () => {
    if (!organizationId || organizationId !== state.activeJobId || !currentOrganization) return;
    const values = readOrganizationForm();
    if (savingJobId !== organizationId && sameOrganization(values, currentOrganization)) discardDraft(organizationId);
    else saveDraft(organizationId, values, drafts.get(organizationId)?.base || currentOrganization);
    renderDraftStatus();
  });
  window.addEventListener("active-job-change", () => {
    if (organizationId === state.activeJobId) return;
    for (const field of form.elements) field.disabled = true;
  });
  window.addEventListener("beforeunload", event => {
    if (!drafts.size) return;
    event.preventDefault(); event.returnValue = "";
  });
  window.addEventListener("job-deleted", event => {
    discardDraft(event.detail);
    loadedDrafts.delete(event.detail);
    renderDraftStatus();
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const jobId = state.activeJobId; if (!jobId || jobId !== organizationId || savingJobId) return;
    const submittedDraft = drafts.get(jobId);
    const values = readOrganizationForm();
    const button = form.querySelector('button[type="submit"]'); button.disabled = true;
    savingJobId = jobId; renderDraftStatus();
    try {
      const job = await api(`/api/jobs/${encodeURIComponent(jobId)}/organization`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(organizationPayload(values)) });
      const latest = drafts.get(jobId);
      if (latest === submittedDraft || latest && sameOrganization(latest.values, organizationValues(job))) discardDraft(jobId);
      else if (latest) saveDraft(jobId, latest.values, organizationValues(job));
      if (state.activeJobId === jobId) applyJobDetail(job);
      await loadProduct();
      toast(drafts.has(jobId) ? "已保存提交时的记录；后续修改尚未保存。" : "实验记录已保存", "success");
    } catch (error) { toast(error.message, "error"); }
    finally { savingJobId = null; button.disabled = !state.activeJobId; renderDraftStatus(); }
  });
  // History rows omit editable notes. Wait for the full detail before enabling the form.
  window.addEventListener("job-rendered", event => { renderResultSummary(event.detail === state.activeJob ? event.detail : null); });
}

async function renderResultSummary(job) {
  const form = document.querySelector("#organization-form");
  if (!job) {
    organizationId = null; currentOrganization = null; summaryKey = ""; summaryGeneration += 1;
    renderDraftStatus();
    form.reset();
    for (const field of form.elements) field.disabled = true;
    document.querySelector("#organization-summary").textContent = "选择任务后编辑实验记录";
    const download = document.querySelector("#download-result-bundle"); download.hidden = true; download.removeAttribute("href");
    resultSummary.set("选择任务后查看。");
    return;
  }
  if (job.id !== state.activeJobId) return;
  if (!product.available) {
    document.querySelector("#download-result-bundle").hidden = true;
    resultSummary.set(state.productStatus === "unsupported"
      ? "当前服务版本尚未启用结果摘要。现有日志、文件与分析仍可查看。"
      : state.productStatus === "error"
        ? "结果摘要服务暂时无法连接，请稍后刷新页面。现有日志、文件与分析仍可查看。"
        : "正在读取结果摘要服务，现有日志、文件与分析可继续查看。");
    return;
  }
  for (const field of form.elements) field.disabled = field.type === "submit" && Boolean(savingJobId);
  organizationId = job.id;
  currentOrganization = organizationValues(job);
  loadDraft(job.id);
  let draft = drafts.get(job.id);
  if (draft && savingJobId !== job.id && sameOrganization(draft.values, currentOrganization)) {
    discardDraft(job.id); draft = null;
  }
  const values = draft?.values || currentOrganization;
  document.querySelector("#job-project").value = values.project;
  document.querySelector("#job-tags").value = values.tags;
  document.querySelector("#job-notes").value = values.notes;
  document.querySelector("#job-pinned").checked = values.pinned;
  renderDraftStatus();
  const canExport = ["completed", "failed", "cancelled", "interrupted"].includes(job.status);
  const download = document.querySelector("#download-result-bundle");
  download.hidden = !canExport;
  download.href = `/api/jobs/${encodeURIComponent(job.id)}/result-bundle`;
  const key = `${job.id}:${job.status}:${job.updated_at || ""}`;
  if (key === summaryKey) return;
  summaryKey = key;
  const generation = ++summaryGeneration;
  if (!canExport) {
    resultSummary.set(job.status === "running" ? "计算进行中。可查看模拟时间与原生日志更新；结果生成后可继续分析和导出。" : "任务准备或排队中。开始运行后会显示进度。");
    return;
  }
  resultSummary.set("正在读取结果摘要…");
  try {
    const summary = await api(`/api/jobs/${encodeURIComponent(job.id)}/summary`);
    if (generation !== summaryGeneration || state.activeJobId !== job.id) return;
    const label = job.dry_run ? "命令检查已结束，未执行模拟" : job.is_example ? "教学示例结果" : job.status === "completed" ? "计算已完成，请继续检查结果" : "任务已停止，可检查已保存的结果";
    resultSummary.set({ summary, label });
  } catch (error) {
    if (generation === summaryGeneration && state.activeJobId === job.id) { resultSummary.set(`摘要暂时无法读取：${error.message}`); summaryKey = ""; }
  }
}
