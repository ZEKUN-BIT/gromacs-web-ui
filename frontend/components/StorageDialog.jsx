import WorkbenchHeading from "./WorkbenchHeading.jsx";
import { StoragePreview, StorageRows, StorageUsage } from "./StorageResults.jsx";
export default function StorageDialog() {
  return (
    <dialog id="storage-dialog" className="storage-dialog" aria-labelledby="storage-title">
      <div className="storage-heading">
        <div>
          <WorkbenchHeading icon="folder" level={3} id="storage-title">项目空间管理</WorkbenchHeading>
          <p>查看占用，预览后清理已完成或已取消的任务。</p>
        </div>
        <button id="close-storage" className="tool-button" type="button" aria-label="关闭空间管理">
          关闭
        </button>
      </div>
      <div id="storage-summary" className="storage-summary" role="status" aria-live="polite">
        <StorageUsage />
      </div>
      <p id="storage-error" className="job-alert" role="alert" hidden />
      <fieldset id="storage-options" className="storage-options">
        <legend>清理范围</legend>
        <label>
          <input type="radio" name="storage-mode" value="intermediates" defaultChecked />
          清理可丢弃的中间轨迹与备份
        </label>
        <label>
          <input id="storage-logs" type="checkbox" />
          同时清理所选任务的日志与日志备份
        </label>
        <label className="storage-delete-option">
          <input type="radio" name="storage-mode" value="delete_jobs" />
          删除所选任务及全部结果（包括输入、生产轨迹和报告）
        </label>
      </fieldset>
      <p className="storage-note">
        常规清理保留输入、拓扑、MDP、checkpoint、生产轨迹及分析报告。失败、中断和活动任务自动受保护。
      </p>
      <div className="storage-toolbar">
        <label htmlFor="storage-search">
          筛选任务
          <input id="storage-search" type="search" placeholder="名称或 ID" maxLength="255" />
        </label>
        <button id="storage-select-visible" className="tool-button" type="button">
          选择当前可清理任务
        </button>
        <button id="storage-refresh" className="tool-button" type="button">
          刷新占用
        </button>
      </div>
      <div id="storage-jobs" className="storage-jobs" aria-label="任务占用列表">
        <StorageRows />
      </div>
      <div id="storage-pager" className="storage-toolbar" hidden>
        <button type="button" id="storage-previous" className="tool-button">
          上一页
        </button>
        <span id="storage-page-status" role="status" />
        <button type="button" id="storage-next" className="tool-button">
          下一页
        </button>
      </div>
      <div id="storage-preview" className="storage-preview" hidden>
        <StoragePreview />
      </div>
      <p id="storage-status" role="status" aria-live="polite" />
      <div className="dialog-actions">
        <button id="storage-preview-button" className="tool-button" type="button">
          预览清理
        </button>
        <button id="storage-execute" className="danger-action" type="button" disabled>
          确认清理…
        </button>
      </div>
    </dialog>
  );
}
