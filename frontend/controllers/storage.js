import { size, storagePreview, storageRows, storageUsage } from '../storage-state.js';
import { api, confirmDialog, toast } from "./core.js";

export function bindStorage() {
  const dialog = document.querySelector("#storage-dialog");
  const opener = document.querySelector("#open-storage");
  if (!dialog || !opener || dialog.dataset.bound) return;
  dialog.dataset.bound = "true";
  const find = (id) => dialog.querySelector(`#storage-${id}`);
  let overview = null;
  let preview = null;
  let busy = false;
  let offset = 0;
  let refreshGeneration = 0;
  let searchTimer;
  const pager = find('pager'), previous = find('previous'), next = find('next'), pageStatus = find('page-status');
  const selected = new Set();

  function message(text = "") {
    find("error").textContent = text;
    find("error").hidden = !text;
  }

  function invalidate() {
    preview = null;
    storagePreview.set(null);
    find("preview").hidden = true;
    find("execute").disabled = true;
    find("status").textContent = "";
  }

  function setBusy(value) {
    busy = value;
    find("options").disabled = value;
    for (const id of ["refresh", "select-visible", "preview-button", "search"]) find(id).disabled = value;
    renderJobs();
    find("execute").disabled = value || !preview?.jobs.length;
    document.querySelector("#close-storage").disabled = value;
    previous.disabled = value || offset === 0;
    next.disabled = value || !overview?.has_more;
  }

  function visibleJobs() {
    const filter = find("search").value.trim().toLocaleLowerCase();
    return (overview?.jobs || []).filter((job) => `${job.name} ${job.id}`.toLocaleLowerCase().includes(filter));
  }

  function renderJobs() {
    storageRows.set({ jobs: visibleJobs(), selected: new Set(selected), busy, toggle });
    renderPageStatus();
  }

  function toggle(id, checked) {
    if (busy) return;
    if (checked && selected.size >= 200) { message('一次最多选择 200 个任务，请分批清理。'); return; }
    if (checked) selected.add(id); else selected.delete(id);
    invalidate();
    renderJobs();
  }

  function renderPageStatus() {
    const total = overview?.total ?? overview?.jobs.length ?? 0;
    pageStatus.textContent = total ? `第 ${offset + 1}–${offset + (overview?.jobs.length || 0)} 项，共 ${total} 项 · 已选 ${selected.size}` : "没有任务";
    pager.hidden = total <= 50 && !selected.size;
  }

  async function refresh(force = false) {
    const generation = ++refreshGeneration;
    setBusy(true);
    message();
    invalidate();
    storageUsage.set("正在统计占用…");
    try {
      const query = new URLSearchParams({ limit: "50", offset: String(offset), search: find("search").value.trim() });
      if (force) query.set("refresh", "true");
      const result = await api(`/api/storage?${query}`);
      if (generation !== refreshGeneration) return;
      overview = result;
      if (!overview.jobs.length && offset > 0) {
        offset = Math.max(0, Math.floor(((overview.total || 1) - 1) / 50) * 50);
        return await refresh(force);
      }
      for (const job of overview.jobs) if (!job.eligible) selected.delete(job.id);
      storageUsage.set(overview);
      renderJobs();
    } catch (error) {
      if (generation !== refreshGeneration) return;
      storageUsage.set("占用统计失败。");
      message(error.message);
    } finally { if (generation === refreshGeneration) setBusy(false); }
  }

  function request() {
    return { job_ids: [...selected], mode: dialog.querySelector("[name='storage-mode']:checked").value, include_logs: find("logs").checked };
  }

  async function showPreview() {
    if (!selected.size) { message("请先选择要清理的任务。"); return; }
    setBusy(true);
    message();
    invalidate();
    try {
      const selection = request();
      const result = await api("/api/storage/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(selection) });
      preview = { ...result, selection };
      storagePreview.set(result);
      find('preview').hidden = false;
      find("status").textContent = result.jobs.length ? "预览有效期 10 分钟；清理前将再次检查任务状态和文件。" : "所选任务没有可清理的文件。";
    } catch (error) { message(error.message); }
    finally { setBusy(false); }
  }

  async function execute() {
    if (!preview?.jobs.length || busy) return;
    const saved = preview;
    const deleting = saved.selection.mode === "delete_jobs";
    setBusy(true);
    try {
      const confirmed = await confirmDialog({
        title: deleting ? "删除任务及全部结果" : "确认清理所选文件",
        subtitle: `预计回收 ${size(saved.total_bytes)}，操作完成后无法撤销`,
        items: [deleting ? "将删除所选任务的输入、checkpoint、生产轨迹、分析报告和全部其他结果。" : "将删除预览列出的中间轨迹与备份文件。",
          saved.selection.include_logs && !deleting ? "任务日志及日志备份也将被删除。" : "",
          ...saved.jobs.map((job) => `${job.name}：${size(job.bytes)}`)],
        confirmText: deleting ? "永久删除所选任务" : "确认清理", cancelText: "返回检查", tone: "danger",
      });
      if (!confirmed) return;
      const result = await api("/api/storage/cleanup", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...saved.selection, preview_token: saved.preview_token }) });
      selected.clear();
      invalidate();
      await refresh();
      find("status").textContent = `已清理 ${result.deleted_files} 个文件，释放约 ${size(result.deleted_bytes)}，删除 ${result.deleted_jobs.length} 个任务。`;
      if (result.skipped_jobs.length) message(result.skipped_jobs.map((job) => `${job.id}：${job.reason}`).join("；"));
      toast("空间清理完成");
      document.dispatchEvent(new CustomEvent("storage-cleaned", { detail: result }));
    } catch (error) { invalidate(); message(error.message); }
    finally { setBusy(false); }
  }

  opener.addEventListener("click", () => { dialog.showModal(); refresh(); });
  document.querySelector("#close-storage").addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => { if (busy) event.preventDefault(); });
  find("refresh").addEventListener("click", () => refresh(true));
  previous.addEventListener("click", () => { offset = Math.max(0, offset - 50); refresh(); });
  next.addEventListener("click", () => { offset += 50; refresh(); });
  find("search").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { offset = 0; refresh(); }, 250);
  });
  find("options").addEventListener("change", () => {
    find("logs").disabled = dialog.querySelector("[name='storage-mode']:checked").value === "delete_jobs";
    invalidate();
  });
  find("select-visible").addEventListener("click", () => {
    for (const job of visibleJobs()) if (job.eligible && selected.size < 200) selected.add(job.id);
    renderJobs();
    invalidate();
  });
  find("preview-button").addEventListener("click", showPreview);
  find("execute").addEventListener("click", execute);
}
