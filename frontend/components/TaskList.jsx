import { taskList } from "../view-state.js";
import { els, ACTIVE_STATES, STATUS_LABELS, WORKFLOW_LABELS } from "../controllers/core.js";
import { selectJob, changeJobsPage } from "../controllers/jobs.js";
import { cancelJob, deleteJob } from "../controllers/job-actions.js";
import { toast } from "../controllers/core.js";

function EmptyJobs({ busy, search, project }) {
  const [title, hint, icon] = busy
    ? ["正在读取任务…", "", "clock"]
    : search
      ? ["没有匹配任务", "试试其他任务名、状态或工作流。", "search"]
      : project
        ? ["当前项目暂无任务", "切换项目，或查看全部项目。", "folder"]
        : ["暂无任务", "提交模拟后，在这里查看进度与结果。"];
  function clear() {
    els.jobFilter.value = "";
    els.jobFilter.focus({ preventScroll: true });
    els.jobFilter.dispatchEvent(new Event("input", { bubbles: true }));
  }
  return (
    <div className="empty-jobs">
      {icon ? (
        <span className="empty-job-icon" data-ui-icon={icon} aria-hidden="true" />
      ) : (
        <svg className="empty-job-art" viewBox="0 0 82 54" aria-hidden="true" focusable="false">
          <use href="/static/illustrations/workbench.svg#run-log" />
        </svg>
      )}
      <strong>{title}</strong>
      {hint && <small>{hint}</small>}
      {!busy && search && (
        <button type="button" className="tool-button" data-clear-job-search="" onClick={clear}>
          清除搜索词
        </button>
      )}
    </div>
  );
}
function formatTime(iso) {
  const date = new Date(iso);
  if (!iso || !Number.isFinite(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function TaskRow({ job, active, changed }) {
  const running = ACTIVE_STATES.has(job.status);
  return (
    <div className={`job-item${active ? " active" : ""}`} data-job-id={job.id} data-status={job.status}>
      <button
        className="job-select"
        type="button"
        data-action="select"
        title={`${job.name}\n结果目录：${job.directory_name || job.id}`}
        onClick={() => selectJob(job.id)}
      >
        <span className="job-titleline">
          <span data-ui-icon="file" aria-hidden="true" />
          <strong>
            {job.pinned ? "置顶 · " : ""}
            {job.name}
          </strong>
        </span>
        <span className="job-meta">
          <span className={`badge ${job.status}${changed ? " status-changed" : ""}`}>
            {STATUS_LABELS[job.status] || job.status}
          </span>
          <small className="job-time">{formatTime(job.created_at)}</small>
          <small>{WORKFLOW_LABELS[job.workflow] || job.workflow}</small>
        </span>
        <small className="job-directory" title="结果目录">
          {job.directory_name || job.id}
        </small>
      </button>
      <div className="job-footer">
        <div className="job-actions" aria-label={`${job.name} 操作`}>
          <button
            className="job-action icon-only"
            type="button"
            data-action="select"
            data-ui-icon="open"
            title="查看任务详情"
            onClick={() => selectJob(job.id)}
          >
            查看
          </button>
          {running ? (
            <button
              key="cancel"
              className="job-action warn icon-only"
              type="button"
              data-action="cancel"
              data-ui-icon="stop"
              title="取消任务"
              onClick={() => cancelJob(job.id)}
            >
              取消
            </button>
          ) : (
            <button
              key="delete"
              className="job-action danger icon-only"
              type="button"
              data-action="delete"
              data-ui-icon="trash"
              title="删除任务"
              onClick={() => deleteJob(job.id)}
            >
              删除
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
export default function TaskList() {
  const { rows, active, changed, busy, search, project, offset, total, more } = taskList.useValue();
  const page = (direction) => changeJobsPage(direction).catch((error) => toast(error.message, "error"));
  return (
    <>
      <nav className="jobs-list" id="jobs-list" aria-label="任务列表">
        {rows.length ? (
          rows.map((job) => (
            <TaskRow key={job.id} job={job} active={job.id === active} changed={changed?.has(job.id)} />
          ))
        ) : (
          <EmptyJobs busy={busy} search={search} project={project} />
        )}
      </nav>
      <div className="jobs-pager" aria-label="任务列表分页">
        <button
          id="jobs-previous"
          className="tool-button"
          type="button"
          disabled={busy || !offset}
          onClick={() => page(-1)}
        >
          上一页
        </button>
        <span id="jobs-page-status" role="status" aria-live="polite">
          {busy
            ? "正在读取…"
            : `${total ? Math.floor(offset / 50) + 1 : 0} / ${Math.ceil(total / 50)} · ${total} 项`}
        </span>
        <button
          id="jobs-next"
          className="tool-button"
          type="button"
          disabled={busy || !more}
          onClick={() => page(1)}
        >
          下一页
        </button>
      </div>
    </>
  );
}
