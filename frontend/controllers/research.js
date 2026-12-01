import { viewState } from "../view-state.js";
import { api, debounce, state } from "./core.js";

export const research = viewState({ jobId: null, report: null, message: "", canCreate: false });
export const catalog = viewState({ jobs: [], reference: [], other: [], offset: 0, hasMore: false, message: "" });
const emptyComparison = { result: null, error: "", busy: false };
export const comparison = viewState(emptyComparison);
const reportCache = new Map();
let reportRequest, comparisonRequest, catalogRequest;
let search = "", offset = 0;

async function refreshCatalog() {
  catalogRequest?.abort();
  const request = catalogRequest = new AbortController();
  const query = new URLSearchParams({ limit: "50", offset: String(offset), search, include_total: "false" });
  try {
    const page = await api(`/api/research/jobs?${query}`, { signal: request.signal });
    if (request.signal.aborted) return;
    const { report } = research.get();
    const current = catalog.get();
    const reference = current.reference.length || !report?.job ? current.reference : [report.job];
    const range = page.jobs.length ? `第 ${offset + 1}–${offset + page.jobs.length} 条报告` : "本页没有报告";
    catalog.set({ ...current, jobs: page.jobs, reference, offset, hasMore: page.has_more,
      message: `${range} · 已选任务跨页保留` });
  } catch (error) {
    if (!request.signal.aborted) catalog.set({ ...catalog.get(), message: error.message });
  }
}
const delayedRefresh = debounce(refreshCatalog, 250);
export function searchCatalog(value) {
  catalogRequest?.abort();
  search = value.trim(); offset = 0;
  delayedRefresh();
}
export function changeCatalogPage(direction) {
  offset = Math.max(0, catalog.get().offset + direction * 50);
  return refreshCatalog();
}
export function selectReports(group, selected) {
  catalog.set({ ...catalog.get(), [group]: selected });
}

export async function renderResearch(job) {
  reportRequest?.abort();
  const cacheKey = JSON.stringify([job.id, job.status, job.updated_at, job.storage_revision || 0]);
  const cached = job.status === "completed" && reportCache.get(cacheKey);
  const previous = research.get();
  if (cached && previous.report === cached && previous.jobId === job.id) return;
  const request = reportRequest = new AbortController();
  if (previous.jobId !== job.id) resetComparison();
  const base = { jobId: job.id, canCreate: job.status === "completed" && !job.dry_run };
  research.set({ ...base, report: null, message: "正在读取研究报告…" });
  try {
    const report = cached || await api(`/api/jobs/${encodeURIComponent(job.id)}/research`, { signal: request.signal });
    if (request.signal.aborted || state.activeJobId !== job.id) return;
    if (!cached && job.status === "completed") {
      if (reportCache.size >= 8) reportCache.delete(reportCache.keys().next().value);
      reportCache.set(cacheKey, report);
    }
    research.set({ ...base, report, message: "" });
  } catch (error) {
    if (request.signal.aborted || state.activeJobId !== job.id) return;
    research.set({ ...base, report: null, message: error.message });
  }
  await refreshCatalog();
}
function resetComparison() {
  comparisonRequest?.abort();
  comparison.set(emptyComparison);
}
export async function compareReports() {
  if (comparison.get().busy) return;
  const { reference, other } = catalog.get();
  const request = comparisonRequest = new AbortController();
  comparison.set({ ...emptyComparison, busy: true });
  try {
    const result = await api("/api/research/compare", { method: "POST", signal: request.signal,
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        reference_jobs: reference.map(job => job.id), comparison_jobs: other.map(job => job.id),
      }) });
    if (!request.signal.aborted) comparison.set({ ...emptyComparison, result });
  } catch (error) {
    if (!request.signal.aborted) comparison.set({ ...emptyComparison, error: error.message });
  }
}

export function createResearch() {
  document.querySelector("#analyze-job").click();
  const form = document.querySelector("#existing-analysis-form");
  form.elements.do_research.checked = true;
  form.dispatchEvent(new Event("change", { bubbles: true }));
}
export function bindResearch() {
  for (const type of ["workspace-view-change", "detail-tab-change", "active-job-change"]) window.addEventListener(type, () => {
    const jobChanged = state.activeJobId !== research.get().jobId;
    if (jobChanged || state.workspaceView !== "detail" || state.detailTab !== "research") reportRequest?.abort();
    if (jobChanged) resetComparison();
  });
  document.addEventListener("storage-cleaned", event => {
    const removed = new Set(event.detail.deleted_jobs);
    if (removed.size) {
      const before = catalog.get();
      const keep = items => items.filter(item => !removed.has(item.id));
      catalog.set({ ...before, jobs: keep(before.jobs), reference: keep(before.reference), other: keep(before.other) });
      for (const [key, cached] of reportCache) if (removed.has(cached.job.id)) reportCache.delete(key);
      if (removed.has(research.get().jobId)) {
        reportRequest?.abort();
        research.set({ jobId: null, report: null, message: "", canCreate: false });
      }
      resetComparison();
    }
    refreshCatalog();
  });
}
