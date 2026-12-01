import { fileResults, qualityResults, plotResults } from "../result-state.js";
import { flushSync } from "react-dom";
import { taskList } from "../view-state.js";
// 任务模块：任务列表、活动任务详情（日志/文件/图谱）、提交与选择任务。任务操作见 job-actions.js。

import {
  STATUS_LABELS,
  ACTIVE_STATES,
  els,
  state,
  updateText,
  toast,
  api,
  confirmSubmitWarnings,
  replaySwapAnimation,
  showWorkspaceView,
  showDetailTab,
} from "./core.js";
import { setJobMetrics } from "./job-metrics.js";
import { resetLogState } from "./log-viewer.js";
import { renderPlots, resetPlotFilters, updatePlotOptions } from "./plots.js";
import { renderResearch } from "./research.js";
import {
  captureSubmissionSnapshot,
  isSubmissionSnapshotReady,
  requiredSubmitIssues,
  submitWarnings,
  friendlyPreviewError,
  refreshPreview,
} from "./form.js";
import { apiSubmissionIssues, clearSubmissionIssues, showSubmissionIssues } from "./submission-validation.js";
import { uploadJob, bindUploadRecovery } from "./submission-upload.js";

/* ---------- 任务列表（签名对比，按需渲染 + 事件委托） ---------- */

function computeJobsSignature() {
  return (
    state.jobs.map((job) => `${job.id}:${job.status}:${job.step_index}:${job.name}:${job.project}:${job.pinned}:${JSON.stringify(job.tags)}`).join("|") +
    `#${state.activeJobId}:${state.jobFilter}:${state.jobProject}:${state.jobsOffset}:${state.jobsTotal}:${state.jobsHasMore}:${state.jobsBusy}`
  );
}

export function renderJobs() {
  const signature = computeJobsSignature();
  if (signature === state.jobsSignature) return;
  state.jobsSignature = signature;
  const focused = document.activeElement;
  const row = focused?.closest(".job-item");
  flushSync(() => taskList.set({ rows: state.jobs.map(job => ({...job})), active: state.activeJobId,
    changed: state.changedJobIds, busy: state.jobsBusy, offset: state.jobsOffset, total: state.jobsTotal,
    more: state.jobsHasMore, search: state.jobFilter.trim(), project: state.jobProject }));
  if (row && !focused.isConnected) (row.isConnected ? row.querySelector(".job-select") : els.jobFilter)?.focus({preventScroll:true});
}

export function applyJobsPayload(payload, snapshot = "") {
  const previousStatuses = new Map(state.jobs.map((job) => [job.id, job.status]));
  state.jobs = payload.jobs || [];
  state.jobsSnapshot = snapshot;
  state.jobsTotal = payload.total ?? state.jobs.length;
  state.jobsHasMore = Boolean(payload.has_more);
  state.changedJobIds = new Set(
    state.jobs.filter((job) => previousStatuses.has(job.id) && previousStatuses.get(job.id) !== job.status).map((job) => job.id),
  );
  // A task absent from this page may still exist elsewhere in the history.
  if (!state.activeJobId) {
    state.activeJobId = state.jobs[0]?.id || null;
    state.activeJob = null;
    resetLogState();
    state.artifactKey = "";
    state.filesSignature = "";
    state.plotsSignature = "";
  }
  renderJobs();
  if (!state.viewChosen) showWorkspaceView("compose");
  renderActiveJob();
  window.dispatchEvent(new CustomEvent("jobs-updated"));
}

export function forgetDeletedJob(jobId) {
  window.dispatchEvent(new CustomEvent("job-deleted", { detail: jobId }));
  if (state.activeJobId !== jobId) return;
  state.activeJobId = null;
  state.activeJob = null;
  resetActiveJobPanel();
}

export function applyJobDetail(job) {
  if (!job || job.id !== state.activeJobId) return;
  // An older response may finish after a worker update or a user action.
  if (state.activeJob?.id === job.id && state.activeJob.version > job.version) return;
  state.activeJob = job;
  const summary = state.jobs.find((item) => item.id === job.id);
  if (summary) Object.assign(summary, {
    status: job.status,
    updated_at: job.updated_at,
    current_step: job.current_step,
    step_index: job.step_index,
    step_count: job.step_count,
    exit_code: job.exit_code,
    error: job.error,
    progress_percent: job.progress_percent,
    simulation_progress: job.simulation_progress,
    performance_ns_per_day: job.performance_ns_per_day,
    project: job.project,
    tags: job.tags,
    notes: job.notes,
    pinned: job.pinned,
  });
  renderJobs();
  renderActiveJob();
}

// Associate a validator only with the exact REST object that was received.
const detailSnapshots = new WeakMap();
export function knownDetailSnapshot(job) { return detailSnapshots.get(job) || ""; }

export async function fetchDetail(jobId, signal) {
  let snapshot;
  const detail = await api(`/api/jobs/${encodeURIComponent(jobId)}`, {
    signal,
    onResponse(response) { snapshot = response.headers.get("X-Job-Snapshot"); },
  });
  if (snapshot) detailSnapshots.set(detail, snapshot);
  return detail;
}

let jobsRequestGeneration = 0;

export async function refreshJobs() {
  const generation = ++jobsRequestGeneration;
  const search = state.jobFilter.trim();
  const query = new URLSearchParams({ limit: "50", offset: String(state.jobsOffset), search, project: state.jobProject || "" });
  state.jobsBusy = true;
  renderJobs();
  try {
    let snapshot = "";
    const fetchPage = () => api(`/api/jobs?${query}`, {
      onResponse(response) { snapshot = response.headers.get("X-Jobs-Snapshot") || ""; },
    });
    let payload = await fetchPage();
    if (generation !== jobsRequestGeneration || search !== state.jobFilter.trim()) return;
    if (state.jobsOffset > 0 && state.jobsOffset >= payload.total) {
      state.jobsOffset = Math.max(0, Math.floor((payload.total - 1) / 50) * 50);
      query.set("offset", String(state.jobsOffset));
      window.dispatchEvent(new CustomEvent("jobs-page-change"));
      payload = await fetchPage();
      if (generation !== jobsRequestGeneration || search !== state.jobFilter.trim()) return;
    }
    applyJobsPayload(payload, snapshot);
    const jobId = state.activeJobId;
    if (!jobId || state.workspaceView !== "detail") return;
    try {
      const previous = state.activeJob;
      const detail = await fetchDetail(jobId);
      if (generation === jobsRequestGeneration && (previous === state.activeJob || detail.version > state.activeJob?.version)) applyJobDetail(detail);
    } catch (error) {
      if (generation !== jobsRequestGeneration || search !== state.jobFilter.trim() || jobId !== state.activeJobId) return;
      if (error.status !== 404) throw error;
      forgetDeletedJob(jobId);
      applyJobsPayload(payload, snapshot);
      window.dispatchEvent(new CustomEvent("active-job-change"));
    }
  } finally {
    if (generation === jobsRequestGeneration && search === state.jobFilter.trim()) {
      state.jobsBusy = false;
      renderJobs();
    }
  }
}

export async function changeJobsPage(direction) {
  if (state.jobsBusy || (direction > 0 && !state.jobsHasMore)) return;
  state.jobsOffset = Math.max(0, state.jobsOffset + direction * 50);
  window.dispatchEvent(new CustomEvent("jobs-page-change"));
  await refreshJobs();
}

/* ---------- 活动任务详情（日志/文件智能拉取） ---------- */

function resetActiveJobPanel() {
  els.cloneJob.disabled = els.compareJob.disabled = true;
  window.dispatchEvent(new CustomEvent("job-rendered", { detail: null }));
  updateText(els.activeJobTitle, "未选择任务");
  updateText(els.terminalTitle, "run.log");
  updateText(els.jobStatus, "空闲");
  els.jobStatus.dataset.state = "idle";
  setJobMetrics();
  updateText(els.jobExit, "-");
  updateText(els.jobDuration, "-");
  updateText(els.jobPeakMemory, "-");
  updateText(els.jobDirectory, "-");
  updateText(document.querySelector("#progress-observation"), "");
  els.progress.dataset.state = "idle";
  els.progress.dataset.unknown = "false";
  els.progress.setAttribute("aria-valuenow", "0");
  els.progress.setAttribute("aria-valuetext", "未选择任务");
  els.progressFill.style.transform = "scaleX(0)";
  els.cancelJob.disabled = true;
  els.benchmarkJob.disabled = true;
  document.querySelector("#analyze-job").hidden = true;
  document.querySelector("#analysis-source-job").hidden = true;
  els.adoptJob.hidden = true;
  els.resumeJob.hidden = true;
  els.retryJob.hidden = true;
  els.skipJob.hidden = true;
  els.jobError.hidden = true;
  els.skippedStepsNotice.hidden = true;
  qualityResults.set("暂无质量报告");
  resetLogState();
  if (state.filesSignature !== "unselected") {
    state.filesSignature = "unselected";
    filePage = null;
    syncFileSearch(null);
    els.outputFiles.hidden = false;
    els.outputFiles.dataset.jobId = "";
    fileResults.set(null);
    renderFilePager();
    updateText(els.fileCount, "0 个");
  }
  if (state.plotsSignature !== "") {
    state.plotsSignature = "";
    plotResults.set(null);
    updateText(els.plotCount, "0 张");
  }
  if (els.downloadPlots) {
    els.downloadPlots.hidden = true;
    els.downloadPlots.href = "#";
  }
  if (els.downloadLog) els.downloadLog.hidden = true;
}

export async function renderActiveJob() {
  if (state.workspaceView !== "detail") return;
  const summary = state.jobs.find((item) => item.id === state.activeJobId);
  const job = state.activeJob?.id === state.activeJobId ? state.activeJob : summary;
  if (!job) {
    resetActiveJobPanel();
    return;
  }
  window.dispatchEvent(new CustomEvent("job-rendered", { detail: job }));

  updateText(els.activeJobTitle, job.name);
  document.querySelector("#analyze-job").hidden = job.status !== "completed" || Boolean(job.dry_run);
  const sourceButton = document.querySelector("#analysis-source-job");
  sourceButton.hidden = !job.analysis_source;
  sourceButton.textContent = job.analysis_source ? `来源：${job.analysis_source.name}` : "";
  sourceButton.dataset.jobId = job.analysis_source?.job_id || "";
  updateText(els.terminalTitle, `${job.name} · run.log`);
  if (els.downloadLog) {
    els.downloadLog.href = `/api/jobs/${encodeURIComponent(job.id)}/download?path=run.log`;
    els.downloadLog.hidden = false;
  }
  updateText(els.jobStatus, STATUS_LABELS[job.status] || job.status);
  els.jobStatus.dataset.state = job.status;
  const stepLabel = `${job.step_index || 0}/${job.step_count || 0}${job.current_step ? ` · ${job.current_step}` : ""}`;
  updateText(els.jobExit, job.exit_code ?? "-");
  updateText(els.jobDirectory, job.workdir || job.directory_name || job.id);
  els.progress.dataset.state = job.status;
  const fallbackPercent = job.step_count ? Math.min(100, ((job.step_index || 0) / job.step_count) * 100) : 0;
  const hasPercent = job.progress_percent != null && Number.isFinite(Number(job.progress_percent));
  const unknown = job.status === "running" && (!hasPercent || job.progress_observation?.state === "waiting");
  const percent = Math.max(0, Math.min(100, hasPercent ? Number(job.progress_percent) : Number.isFinite(fallbackPercent) ? fallbackPercent : 0));
  els.progress.dataset.unknown = String(unknown);
  if (unknown) els.progress.removeAttribute("aria-valuenow");
  else els.progress.setAttribute("aria-valuenow", String(percent));
  els.progress.setAttribute("aria-valuetext", unknown ? "运行中，暂无法估算进度" : `${STATUS_LABELS[job.status] || job.status}，进度 ${percent.toFixed(1)}%`);
  els.progressFill.style.transform = `scaleX(${unknown ? 0 : percent / 100})`;
  const simulation = job.simulation_progress || {};
  const simulationLabel = simulation.step != null ? ` · step ${simulation.step}${simulation.total_steps ? `/${simulation.total_steps}` : ""}` : "";
  const physicalTime = simulation.time_ps != null ? ` · ${(simulation.time_ps / 1000).toFixed(3)} ns` : "";
  const percentLabel = `${unknown ? "暂无法估算" : `${percent.toFixed(1)}%`}${physicalTime || simulationLabel}`;
  const observation = document.querySelector("#progress-observation");
  if (observation) {
    observation.hidden = !job.progress_observation;
    observation.dataset.state = job.progress_observation?.state || "";
    const updated = job.progress_observation?.updated_at ? ` 最后更新 ${new Date(job.progress_observation.updated_at).toLocaleTimeString()}` : "";
    observation.textContent = `${job.progress_observation?.message || ""}${updated}`;
  }
  const currentRun = (job.step_runs || []).at(-1);
  const startedAt = currentRun?.started_at || job.process_started_at || job.started_at;
  const elapsed = startedAt && job.status === "running" ? Math.max(0, (Date.now() - new Date(startedAt).getTime()) / 60000) : null;
  updateText(els.jobDuration, currentRun?.duration_seconds != null ? `${Number(currentRun.duration_seconds).toFixed(2)} s` : elapsed != null ? `${Math.floor(elapsed / 60)} 小时 ${Math.floor(elapsed % 60)} 分钟` : currentRun ? "运行中" : "-");
  updateText(els.jobPeakMemory, currentRun?.peak_rss_bytes ? formatSize(currentRun.peak_rss_bytes) : "-");
  const benchmarkBest = job.benchmark_results?.best;
  const rawSpeed = benchmarkBest?.ns_per_day ?? simulation.ns_per_day ?? job.performance_ns_per_day;
  const nsPerDay = rawSpeed == null ? NaN : Number(rawSpeed);
  const performanceLabel = Number.isFinite(nsPerDay)
    ? `${nsPerDay.toFixed(2)} ns/day${benchmarkBest ? ` · 1×${benchmarkBest.ntomp}` : ""}`
    : "-";
  const etaSeconds = simulation.eta_seconds == null ? NaN : Number(simulation.eta_seconds);
  const etaText = Number.isFinite(etaSeconds)
    ? etaSeconds < 3600
      ? `${Math.ceil(etaSeconds / 60)} 分钟`
      : etaSeconds < 86400
        ? `${(etaSeconds / 3600).toFixed(1)} 小时`
        : `${(etaSeconds / 86400).toFixed(1)} 天`
    : "-";
  setJobMetrics({ "job-step": stepLabel, "job-percent": percentLabel, "job-performance": performanceLabel, "job-eta": etaText });
  els.cloneJob.disabled = els.cloneJob.hasAttribute("aria-busy");
  els.compareJob.disabled = false;
  els.cancelJob.disabled = !ACTIVE_STATES.has(job.status);
  els.benchmarkJob.disabled = job.status === "preparing" || job.workflow === "benchmark";
  els.adoptJob.hidden = job.status !== "interrupted";
  els.resumeJob.hidden = !job.can_resume_checkpoint;
  els.retryJob.hidden = job.status !== "failed";
  els.skipJob.hidden = !job.can_skip_failed_step;
  const diskWarning = job.disk_usage?.warning ? `磁盘空间告警：剩余 ${formatSize(job.disk_usage.free_bytes)}，请及时清理空间。` : "";
  els.jobError.hidden = !job.error && !diskWarning && !job.deletion_pending;
  const reason = job.skip_step_block_reason || "";
  const recoveryHint = job.status === "failed" && !job.can_skip_failed_step
    ? reason.includes("Parallel") ? "请重试整组并行分析。" : "此步骤不可跳过，请修正原因后重试。"
    : "";
  els.jobError.textContent = [job.failure_advice?.message, job.failure_advice?.recovery, job.error, recoveryHint, diskWarning,
    job.deletion_pending ? "任务文件删除未完成，请再次删除该任务以完成清理。" : ""].filter(Boolean).join("\n");
  if (job.deletion_pending) {
    els.resumeJob.hidden = true;
    els.retryJob.hidden = true;
    els.skipJob.hidden = true;
  }
  const skipped = job.skipped_steps || [];
  els.skippedStepsNotice.hidden = !skipped.length;
  els.skippedStepsNotice.textContent = skipped.length
    ? `已跳过 ${skipped.length} 个可选步骤：${skipped.map((step) => step.title).join("；")}。对应输出可能不完整。`
    : "";

  await refreshJobArtifacts(job);
}

let artifactRequestGeneration = 0;
let artifactController = null;
let artifactRequestedAt = 0;
let artifactPendingKey = "";
const ARTIFACT_REFRESH_MS = 5000;

async function refreshJobArtifacts(job) {
  if (document.hidden || state.workspaceView !== "detail") return;
  const tab = state.detailTab;
  if (!["files", "plots", "quality", "research"].includes(tab)) return;
  const filters = state.plotFilters;
  const fileView = fileViews.get(job.id) || { search: "", offset: 0 };
  if (tab === "files") {
    syncFileSearch(job.id);
    if (els.outputFiles.dataset.jobId !== job.id) showFileLoading();
  }
  const key = `${job.id}:${job.status}:${job.step_index}:${job.exit_code ?? ""}:${job.storage_revision || 0}:${tab}:${JSON.stringify(filters)}:${tab === "files" ? JSON.stringify([fileView.search, fileView.offset]) : ""}`;
  if (key === state.artifactKey && (artifactPendingKey === key || !ACTIVE_STATES.has(job.status) || Date.now() - artifactRequestedAt < ARTIFACT_REFRESH_MS)) return;
  state.artifactKey = key;
  artifactPendingKey = key;
  artifactRequestedAt = Date.now();
  const generation = ++artifactRequestGeneration;
  artifactController?.abort();
  artifactController = new AbortController();
  const signal = artifactController.signal;
  const isCurrent = () => generation === artifactRequestGeneration && state.activeJobId === job.id && state.detailTab === tab && state.artifactKey === key;

  if (tab === "research") {
    await renderResearch(job);
    if (isCurrent()) artifactPendingKey = "";
    return;
  }

  const encoded = encodeURIComponent(job.id);
  const query = new URLSearchParams();
  for (const [key, value] of [["replica", filters.replica], ["metric", filters.metric], ["begin_ns", filters.begin], ["end_ns", filters.end]]) {
    if (value !== "") query.set(key, value);
  }
  const [filesResult, plotsResult] = await Promise.allSettled([
    tab === "plots" ? Promise.resolve(null) : api(`/api/jobs/${encoded}/files?${tab === "quality" ? "quality_only=true" :
      new URLSearchParams({ limit: "100", offset: String(fileView.offset), search: fileView.search.trim() })}`, { signal }),
    tab === "plots" ? api(`/api/jobs/${encoded}/plots?${query}`, { signal }) : Promise.resolve(null),
  ]);
  if (!isCurrent()) return;
  if (filesResult.status === "fulfilled" && tab === "files") {
    const result = filesResult.value;
    if (fileView.offset > 0 && fileView.offset >= result.total) {
      fileViews.set(job.id, { ...fileView, offset: Math.max(0, Math.floor((result.total - 1) / result.limit) * result.limit) });
      return refreshJobArtifacts(job);
    }
    filePage = { ...result, jobId: job.id };
    renderFiles(job.id, result.files || [], result.truncated);
    renderFilePager();
  }
  else if (filesResult.status === "rejected") {
    filePage = null;
    renderFilePager();
    state.filesSignature = "";
    // An error belongs to this file view too. Keep the retry control mounted
    // and focused while that same job's next request is pending.
    if (tab === "files") els.outputFiles.dataset.jobId = job.id;
    els.outputFiles.hidden = false;
    updateText(els.fileCount, "读取失败");
    const error = { error: `文件列表加载失败：${filesResult.reason.message || "连接中断"}`, retry() {
      if (state.activeJobId !== job.id || state.detailTab !== tab) return;
      state.artifactKey = "";
      return renderActiveJob();
    } };
    fileResults.set(error);
    if (tab === "quality") qualityResults.set(error);
  }
  if (filesResult.status === "fulfilled" && tab === "quality") {
    await renderQualityReports(job.id, filesResult.value, isCurrent, signal);
    if (!isCurrent()) return;
  }
  if (plotsResult.status === "fulfilled" && plotsResult.value) {
    els.plotFilterError.hidden = true;
    updatePlotOptions(plotsResult.value);
    renderPlots(job.id, plotsResult.value.plots || [], plotsResult.value.truncated, plotsResult.value.total);
  } else if (plotsResult.status === "rejected") {
    els.plotFilterError.hidden = false;
    els.plotFilterError.textContent = plotsResult.reason.message;
    plotResults.set("图谱加载失败");
  }
  if (filesResult.status === "rejected" || plotsResult.status === "rejected") state.artifactKey = "";
  artifactPendingKey = "";
}

async function renderQualityReports(jobId, listing, isCurrent, signal) {
  const reports = (listing.files || []).filter((file) => /^(quality-[^/]+\.(txt|json)|structure-preflight\.txt|sampling-summary\.json|structural-convergence\.json)$/.test(file.path)).slice(0, 12);
  const results = await Promise.allSettled(reports.map(async (file) => {
    if (file.size > 262144) return { path: file.path, note: `${file.path} 超过预览大小限制，请在输出文件中下载。` };
    const url = `/api/jobs/${encodeURIComponent(jobId)}/download?path=${encodeURIComponent(file.path)}`;
    const raw = await api(url, { responseType: "text", signal });
    let report;
    try { report = JSON.parse(raw); } catch { /* Keep plain-text reports verbatim. */ }
    return { path: file.path, url, raw, report };
  }));
  if (isCurrent()) qualityResults.set({ jobId, total: listing.report_count, reports: results.map((result,i) => result.status === "fulfilled" ? result.value : { path: reports[i].path, note: "报告暂时无法读取，请重新打开质量检查。" }) });
}

function formatSize(size) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function fileExt(path) {
  const base = path.split("/").pop() || path;
  if (base.length > 2 && base.startsWith("#") && base.endsWith("#")) return "bak";
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
}

const fileViews = new Map();
let filePage = null, fileSearchTimer = null;
function invalidateArtifactRequest() {
  clearTimeout(fileSearchTimer);
  artifactController?.abort();
  artifactRequestGeneration += 1;
  artifactPendingKey = "";
  state.artifactKey = "";
}
for (const type of ["workspace-view-change", "detail-tab-change", "active-job-change"]) window.addEventListener(type, invalidateArtifactRequest);

function syncFileSearch(jobId) {
  const search = fileViews.get(jobId)?.search || "";
  if (els.fileFilter.value !== search) els.fileFilter.value = search;
  els.fileFilter.disabled = !jobId;
  els.clearFileFilter.hidden = !search;
  els.fileFilter.placeholder = filePage?.jobId === jobId && filePage.truncated ? "搜索已载入的文件" : "搜索文件名或路径";
}

function showFileLoading() {
  els.outputFiles.hidden = true;
  document.querySelector("#file-pagination").hidden = true;
  updateText(els.fileCount, "读取中…");
}

function renderFilePager() {
  const nav = document.querySelector("#file-pagination");
  nav.hidden = !filePage || !(filePage.offset > 0 || filePage.has_more);
  if (nav.hidden) return;
  updateText(document.querySelector("#files-page-status"), `${filePage.offset + 1}–${filePage.offset + filePage.files.length} / ${filePage.total}`);
  document.querySelector("#files-previous").disabled = filePage.offset === 0;
  document.querySelector("#files-next").disabled = !filePage.has_more;
  for (const [id, direction] of [["files-previous", -1], ["files-next", 1]]) {
    document.getElementById(id).onclick = () => {
      if (filePage?.jobId !== state.activeJobId) return;
      fileViews.set(state.activeJobId, { search: els.fileFilter.value, offset: Math.max(0, filePage.offset + direction * filePage.limit) });
      state.artifactKey = "";
      renderActiveJob();
    };
  }
}

export function applyFileFilter() {
  const jobId = state.activeJobId;
  if (!jobId) return;
  fileViews.set(jobId, { search: els.fileFilter.value, offset: 0 });
  syncFileSearch(jobId);
  if (filePage?.jobId === jobId && !Number.isFinite(filePage.total)) {
    // Older servers return the loaded list, not a page of server-side matches.
    renderFiles(jobId, filePage.files || [], filePage.truncated);
    return;
  }
  invalidateArtifactRequest();
  showFileLoading();
  fileSearchTimer = setTimeout(() => renderActiveJob(), 250);
}

function renderFiles(jobId, files, truncated = false) {
  const query = fileViews.get(jobId)?.search.trim().toLowerCase() || "";
  const paged = Number.isFinite(filePage?.total);
  const matches = query && !paged ? files.filter(file => file.path.toLowerCase().includes(query)) : files;
  const total = paged ? filePage.total : matches.length;
  const filtered = Boolean(query) && (paged || files.length > 0);
  syncFileSearch(jobId);
  els.outputFiles.hidden = false;
  updateText(els.fileCount, filtered ? `${total} 个匹配` : `${total}${truncated ? "+" : ""} 个`);
  const view = JSON.stringify([jobId, query, filePage.offset || 0]);
  if (view !== els.outputFiles.dataset.view) els.outputFiles.scrollTop = 0;
  els.outputFiles.dataset.view = view;
  const signature = JSON.stringify([jobId, filtered, truncated, matches.map(file => [file.path, file.size])]);
  if (signature === state.filesSignature) return;
  state.filesSignature = signature;
  els.outputFiles.dataset.jobId = jobId;
  if (!matches.length) {
    fileResults.set({ filtered, truncated });
    return;
  }
  const groups = [
    { key: "structure", label: "结构", extensions: new Set(["pdb", "gro", "top", "itp", "ndx", "tpr"]) },
    { key: "trajectory", label: "轨迹", extensions: new Set(["xtc", "trr", "cpt"]) },
    { key: "energy", label: "能量", extensions: new Set(["edr", "xvg"]) },
    { key: "log", label: "日志", extensions: null },
  ];
  const grouped = new Map(groups.map((group) => [group.key, []]));
  matches.forEach((file) => {
    const ext = fileExt(file.path);
    const group = groups.find((candidate) => candidate.extensions?.has(ext)) || groups[3];
    grouped.get(group.key).push(file);
  });
  fileResults.set({ jobId, query, groups: groups.filter(group => grouped.get(group.key).length)
    .map(({key, label}) => ({ key, label, files: grouped.get(key).map(file => ({ ...file, ext: fileExt(file.path) || "file", sizeLabel: formatSize(file.size) })) })) });
}

/* ---------- 任务操作 ---------- */

export function bindSubmissionRecovery() {
  bindUploadRecovery(async job => {
    state.activeJobId = null;
    await selectJob(job.id);
    showDetailTab("overview");
    showWorkspaceView("detail");
  });
}

let submissionPending = false;

export async function submitJob() {
  const button = els.submitJob;
  if (submissionPending || button.dataset.busy === "true") return;
  const snapshot = captureSubmissionSnapshot();
  const dataObject = snapshot.params;
  const requiredIssues = requiredSubmitIssues(dataObject);
  if (!String(dataObject.name || "").trim()) requiredIssues.unshift({ field: "name", message: "请先填写任务名" });
  if (requiredIssues.length) {
    showSubmissionIssues(requiredIssues);
    return;
  }
  if (!isSubmissionSnapshotReady(snapshot)) {
    showSubmissionIssues([{ message: "参数或文件已变化，请等待本次预览更新后重新提交。" }]);
    void refreshPreview();
    return;
  }
  submissionPending = true;
  try {
    clearSubmissionIssues();
    const warnings = submitWarnings(dataObject);
    const confirmed = await confirmSubmitWarnings(warnings);
    if (!confirmed) return;
    if (!isSubmissionSnapshotReady(snapshot)) {
      showSubmissionIssues([{ message: "确认期间参数或文件已变化。本次尚未提交，请查看更新后的预览并重新确认。" }]);
      return;
    }
    const data = new FormData();
    data.set("params", JSON.stringify(dataObject));
    snapshot.files.forEach((file) => data.append("files", file));
    button.disabled = true;
    button.dataset.busy = "true";
    button.setAttribute("aria-busy", "true");
    updateText(button.querySelector(".button-label"), "正在上传…");
    const job = await uploadJob(data, button);
    state.activeJobId = job.id;
    state.activeJob = job;
    resetLogState();
    state.artifactKey = "";
    state.filesSignature = "";
    if (job.status === "failed") toast(`任务失败：${job.error || job.name}`, "error");
    else if (job.status === "cancelled") toast(`任务已取消：${job.name}`, "warning");
    else toast(`任务已提交：${job.name}`, "success");
    showDetailTab("overview");
    showWorkspaceView("detail");
    await refreshJobs();
    window.dispatchEvent(new CustomEvent("active-job-change"));
  } catch (error) {
    showSubmissionIssues(apiSubmissionIssues(error, friendlyPreviewError(error.message)));
  } finally {
    submissionPending = false;
    button.dataset.busy = "false";
    button.removeAttribute("aria-busy");
    refreshPreview().catch(() => {});
  }
}

export function selectJob(jobId) {
  if (!jobId) return;
  setSelectedJob(jobId);
  showWorkspaceView("detail");
  state.artifactKey = "";
  void renderActiveJob();
}

export function setSelectedJob(jobId) {
  if (jobId === state.activeJobId) return;
  state.activeJobId = jobId;
  if (fileViews.size >= 64 && !fileViews.has(jobId)) fileViews.delete(fileViews.keys().next().value);
  filePage = null;
  syncFileSearch(jobId);
  showFileLoading();
  resetPlotFilters();
  state.activeJob = null;
  resetLogState();
  state.artifactKey = "";
  state.filesSignature = "";
  state.plotsSignature = "";
  plotResults.set("正在加载图谱…");
  qualityResults.set("正在加载报告…");
  fileResults.set(null);
  renderJobs();
  window.dispatchEvent(new CustomEvent("active-job-change"));
  replaySwapAnimation(".job-panel, .command-panel, .files-panel, .plots-panel");
}
