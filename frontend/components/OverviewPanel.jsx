import RunningMetrics from "./RunningMetrics.jsx";
import { detailTab } from "../view-state.js";

export default function OverviewPanel() {
  const tab = detailTab.useValue();
  return (
    <div className="panel job-panel" data-detail-panel="overview" hidden={tab !== "overview"}>
      <div className="panel-head">
        <div className="overview-heading">
          <h3>运行概览</h3>
          <strong id="job-status" className="job-status-label" data-state="idle">
            空闲
          </strong>
        </div>
        <div className="panel-tools">
          <details className="job-more-actions">
            <summary>更多操作</summary>
            <div className="job-more-actions-body">
              <button
                id="copy-job-directory"
                className="tool-button"
                data-ui-icon="folder"
                type="button"
                title="复制当前任务结果目录"
              >
                复制目录
              </button>

              <button
                id="benchmark-job"
                className="tool-button"
                type="button"
                title="复制当前 TPR，短跑多个线程组合并比较 ns/day"
              >
                性能基准
              </button>
              <button
                id="compare-job"
                className="tool-button"
                data-ui-icon="diff"
                type="button"
                aria-haspopup="dialog"
                aria-controls="job-diff-dialog"
                disabled
              >
                比较参数
              </button>
            </div>
          </details>
          <button id="adopt-job" className="tool-button" type="button" hidden>
            重新接管后台任务
          </button>
          <button
            id="resume-job"
            className="tool-button"
            type="button"
            title="从检查点继续并完成后续步骤"
            hidden
          >
            检查点续跑
          </button>
          <button id="retry-job" className="tool-button" data-ui-icon="retry" type="button" hidden>
            重试失败步骤
          </button>
          <button id="skip-job" className="tool-button" type="button" hidden>
            跳过可选步骤
          </button>
          <button id="cancel-job" className="danger-action" data-ui-icon="stop" type="button" disabled>
            取消任务
          </button>
        </div>
      </div>
      <div id="job-error" className="job-alert" role="status" hidden />
      <RunningMetrics />
      <div
        className="progress"
        id="job-progress"
        role="progressbar"
        aria-label="任务进度"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="0"
        aria-valuetext="未选择任务"
      >
        <div className="progress-fill" id="progress-fill" />
      </div>
      <p id="progress-observation" className="progress-observation" role="status" hidden />
      <div className="metrics-secondary">
        <div>
          <span>步骤耗时</span>
          <strong id="job-duration">-</strong>
        </div>
        <div>
          <span>峰值内存</span>
          <strong id="job-peak-memory">-</strong>
        </div>
        <div>
          <span>退出码</span>
          <strong id="job-exit">-</strong>
        </div>
      </div>
      <div className="job-directory-path">
        <span>结果目录</span>
        <code id="job-directory">-</code>
      </div>
    </div>
  );
}
