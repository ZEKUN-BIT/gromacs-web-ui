// Task updates retain their last known values while connection health is explicit.
import { appendLogChunk } from "./log-viewer.js";
import { state, MAX_LOG_CHARS, updateText } from "./core.js";
import { refreshJobs, fetchDetail, applyJobsPayload, applyJobDetail, knownDetailSnapshot, forgetDeletedJob } from "./jobs.js";
import { renderReadiness } from "./form-environment.js";

let heartbeatTimer = null;
let requestedJobId = null;
let detailRequest = null;

function visibleJobId() {
  return state.workspaceView === "detail" ? state.activeJobId : null;
}

// View and selection can change together during navigation. Read their final
// values once, then bootstrap the detail before negotiating its delta stream.
export async function syncWorkspaceStream() {
  const jobId = visibleJobId();
  if (jobId === requestedJobId || document.hidden) return;
  disconnectEventStream();
  requestedJobId = jobId;
  if (jobId && navigator.onLine !== false) {
    const request = new AbortController();
    detailRequest = request;
    const previous = state.activeJob;
    showConnection("connecting");
    try {
      const job = await fetchDetail(jobId, request.signal);
      if (!request.signal.aborted && visibleJobId() === jobId && (state.activeJob === previous || job.version > state.activeJob?.version)) {
        applyJobDetail(job);
      }
    } catch (error) {
      if (!request.signal.aborted && visibleJobId() === jobId && error.status === 404) {
        forgetDeletedJob(jobId);
        await refreshJobs().catch(() => {});
      }
      // A fresh stream also recovers when the REST bootstrap is unavailable.
    }
    if (request.signal.aborted) return;
    detailRequest = null;
  }
  connectEventStream();
}

let lastSynchronized = null;
let failures = 0;
const HEARTBEAT_TIMEOUT = 45_000; // The service sends a heartbeat every 15 seconds.

function showConnection(status) {
  const disconnected = status === "reconnecting" || status === "offline";
  const labels = {
    connecting: "正在连接实时更新…", live: "实时更新已连接",
    reconnecting: "实时更新正在重连", offline: "实时同步已中断", paused: "实时更新已暂停",
  };
  const notice = document.querySelector("#task-sync-notice");
  if (notice) { notice.hidden = !disconnected; notice.dataset.state = status; }
  updateText(document.querySelector("#task-sync-state"), labels[status]);
  updateText(document.querySelector("#task-sync-message"), disconnected
    ? `${labels[status]}，当前进度可能不是最新状态；后台任务不会因此停止。` : "");
  const time = document.querySelector("#task-sync-time");
  if (time) {
    time.hidden = !lastSynchronized;
    if (lastSynchronized) {
      time.dateTime = lastSynchronized.toISOString();
      time.textContent = `最近同步 ${lastSynchronized.toLocaleTimeString()}`;
    }
  }
}

export function disconnectEventStream() {
  detailRequest?.abort();
  detailRequest = null;
  requestedJobId = null;
  window.clearTimeout(state.reconnectTimer);
  window.clearTimeout(heartbeatTimer);
  state.reconnectTimer = null;
  heartbeatTimer = null;
  state.eventSource?.close();
  state.eventSource = null;
  if (document.hidden) showConnection("paused");
}

export function connectEventStream() {
  disconnectEventStream();
  if (document.hidden) return;
  if (navigator.onLine === false) { showConnection("offline"); return; }
  showConnection(failures ? "reconnecting" : "connecting");
  const query = new URLSearchParams({
    detail_delta: "true", jobs_offset: String(state.jobsOffset), jobs_search: state.jobFilter.trim(), jobs_project: state.jobProject || "",
  });
  if (state.jobsSnapshot) query.set("jobs_snapshot", state.jobsSnapshot);
  requestedJobId = visibleJobId();
  const bootstrap = state.activeJob?.id === requestedJobId ? state.activeJob : null;
  if (requestedJobId) {
    query.set("job_id", requestedJobId);
    const snapshot = knownDetailSnapshot(bootstrap);
    if (snapshot) query.set("detail_snapshot", snapshot);
    if (state.logOffset > 0 || state.logGeneration) {
      query.set("log_offset", String(state.logOffset));
      if (state.logGeneration) query.set("log_generation", state.logGeneration);
    } else query.set("log_tail", String(MAX_LOG_CHARS));
  }
  const source = new EventSource(`/api/events?${query}`);
  state.eventSource = source;

  const failed = () => {
    if (state.eventSource !== source) return;
    disconnectEventStream();
    failures += 1;
    showConnection(navigator.onLine === false || failures >= 3 ? "offline" : "reconnecting");
    if (!document.hidden && navigator.onLine !== false) {
      state.reconnectTimer = window.setTimeout(connectEventStream, Math.min(15_000, 1500 * 2 ** Math.min(failures - 1, 4)));
    }
  };
  const synchronized = () => {
    failures = 0;
    lastSynchronized = new Date();
    showConnection("live");
    window.clearTimeout(heartbeatTimer);
    heartbeatTimer = window.setTimeout(failed, HEARTBEAT_TIMEOUT);
  };
  // A connection opening alone does not certify that fresh task data arrived.
  heartbeatTimer = window.setTimeout(failed, HEARTBEAT_TIMEOUT);
  const receive = (type, apply) => source.addEventListener(type, (event) => {
    if (state.eventSource !== source) return;
    try {
      const payload = JSON.parse(event.data);
      apply(payload, event);
      if (state.eventSource === source) synchronized();
    } catch { failed(); }
  });
  receive("jobs", (payload, event) => {
    if (query.get("jobs_offset") !== String(state.jobsOffset) || query.get("jobs_search") !== state.jobFilter.trim() || query.get("jobs_project") !== (state.jobProject || "")) return;
    if (state.jobsOffset > 0 && state.jobsOffset >= payload.total) {
      void refreshJobs().catch(() => {}).finally(() => { if (state.eventSource === source) connectEventStream(); });
      return;
    }
    applyJobsPayload(payload, event.lastEventId || "");
    if (visibleJobId() !== requestedJobId) void syncWorkspaceStream();
  });
  // Keep the base local to this connection. REST actions can independently
  // replace the displayed job, and a reconnect always starts with a full job.
  let detail = query.has("detail_snapshot") ? bootstrap : null, sequence = 0;
  receive("job", job => {
    detail = job;
    sequence = 0;
    applyJobDetail(detail);
  });
  receive("job-patch", patch => {
    if (!detail || patch.id !== detail.id || patch.base !== sequence) throw new Error("任务详情需重新同步");
    detail = { ...detail, ...patch.set };
    for (const key of patch.remove) delete detail[key];
    sequence += 1;
    applyJobDetail(detail);
  });
  receive("log", chunk => { if (query.get("job_id") === state.activeJobId) appendLogChunk(chunk); });
  receive("worker", payload => {
    if (!state.healthPayload) return;
    state.healthPayload.worker = payload;
    renderReadiness();
  });
  receive("ping", () => {});
  receive("deleted", () => {
    forgetDeletedJob(query.get("job_id"));
    void refreshJobs().catch(() => {}).finally(() => { if (state.eventSource === source) connectEventStream(); });
  });
  source.onerror = failed;
}

export function bindConnectionStatus() {
  document.querySelector("#retry-task-sync")?.addEventListener("click", connectEventStream);
  window.addEventListener("offline", () => { disconnectEventStream(); showConnection("offline"); });
  window.addEventListener("online", connectEventStream);
  window.addEventListener("pagehide", disconnectEventStream);
  window.addEventListener("pageshow", event => { if (event.persisted) connectEventStream(); });
}
