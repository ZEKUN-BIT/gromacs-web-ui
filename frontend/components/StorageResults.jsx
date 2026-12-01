import { size, storagePreview, storageRows, storageUsage } from "../storage-state.js";
import { STATUS_LABELS } from "../controllers/core.js";
const categories = {
  inputs: "输入",
  trajectories: "轨迹",
  checkpoints: "Checkpoint",
  topology_and_parameters: "拓扑与参数",
  logs: "日志",
  reports_and_other: "报告及其他",
};
export function StorageUsage() {
  const overview = storageUsage.useValue();
  if (!overview || typeof overview === "string") return overview;
  return (
    <>
      <strong>运行数据 {size(overview.runtime.bytes)}</strong>
      <span>
        磁盘剩余 {size(overview.disk.free_bytes)} / {size(overview.disk.total_bytes)}
      </span>
      <span>
        任务 {size(overview.runtime.task_bytes)} · 运行目录其他文件 {size(overview.runtime.other_bytes)}
      </span>
      <span>
        {Object.entries(overview.categories)
          .map(([key, bytes]) => `${categories[key] || key} ${size(bytes)}`)
          .join(" · ")}
      </span>
      {overview.cache_max_age_seconds > 0 && (
        <small>已复用近期统计；外部修改文件后可点击“刷新占用”。清理预览始终重新检查。</small>
      )}
    </>
  );
}
export function StorageRows() {
  const model = storageRows.useValue();
  if (!model) return null;
  if (!model.jobs.length) return <p className="storage-note">没有符合筛选的任务。</p>;
  return model.jobs.map((job) => (
    <label key={job.id} className="storage-job">
      <input
        type="checkbox"
        value={job.id}
        checked={model.selected.has(job.id)}
        disabled={model.busy || !job.eligible}
        data-protected={String(!job.eligible)}
        onChange={(e) => model.toggle(job.id, e.target.checked)}
      />
      <span className="storage-job-details">
        <strong>{job.name}</strong>
        <small>
          {STATUS_LABELS[job.status] || job.status} · {size(job.bytes)} · 常规可回收{" "}
          {size(job.reclaimable_bytes)}
        </small>
        {job.protected_reason && <small>{job.protected_reason}</small>}
      </span>
    </label>
  ));
}
export function StoragePreview() {
  const result = storagePreview.useValue();
  return (
    result && (
      <>
        <strong>
          {result.jobs.length} 个任务 · {result.file_count} 个文件 · 预计回收 {size(result.total_bytes)}
        </strong>
        <ul>
          {result.jobs.map((job) => (
            <li key={job.id}>
              {job.name}：{job.file_count} 个文件，{size(job.bytes)}
            </li>
          ))}
          {result.protected_jobs.map((job) => (
            <li key={job.id}>
              {job.id}：已保护，{job.reason}
            </li>
          ))}
        </ul>
        {result.files.length > 0 && (
          <details>
            <summary>查看文件明细{result.files_truncated && "（前 500 项）"}</summary>
            <ul className="storage-file-list">
              {result.files.map((file) => (
                <li key={`${file.job_id}/${file.path}`}>
                  {file.job_id}/{file.path} · {size(file.bytes)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </>
    )
  );
}
