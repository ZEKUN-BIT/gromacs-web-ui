import WorkbenchHeading from "./WorkbenchHeading.jsx";
import { Button } from "@astryxdesign/core/Button";
import { Summary } from "./JobResults.jsx";
import FilesPanel from "./FilesPanel.jsx";
import LogPanel from "./LogPanel.jsx";
import OverviewPanel from "./OverviewPanel.jsx";
import PlotsPanel from "./PlotsPanel.jsx";
import QualityPanel from "./QualityPanel.jsx";
import ResearchPanel from "./ResearchPanel.jsx";
import StructurePanel from "./StructurePanel.jsx";
import TrajectoryPanel from "./TrajectoryPanel.jsx";
import { workspaceView, detailTab } from "../view-state.js";
import { openDetailTab } from "../controllers/workbench-navigation.js";

const detailViews = [
  ["overview", "运行概览", "activity"],
  ["quality", "质量检查", "shield"],
  ["plots", "分析图谱", "chart"],
  ["trajectory", "轨迹动画", "play"],
  ["research", "研究分析", "microscope"],
  ["files", "输出文件", "folder"],
];

export default function TaskDetail() {
  const view = workspaceView.useValue();
  const tab = detailTab.useValue();
  return (
    <section className="monitor-grid" id="detail-view" hidden={view !== "detail"}>
      <div className="detail-header">
        <div className="detail-title-block">
          <WorkbenchHeading icon="activity" id="active-job-title" className="detail-title">
            未选择任务
          </WorkbenchHeading>
          <p className="sync-summary">
            <span id="task-sync-state">正在连接实时更新…</span>
            <time id="task-sync-time" hidden />
          </p>
        </div>
        <div className="detail-analysis-actions">
          <Button
            id="clone-job"
            label="复制并运行"
            variant="secondary"
            icon={<span className="shell-icon" data-ui-icon="copy" />}
            title="复用原始输入与执行模式，创建新任务"
            disabled
          />
          <a id="download-result-bundle" className="tool-button" href="#" download hidden>
            导出结果摘要包
          </a>
          <Button id="analyze-job" label="继续分析" variant="primary" hidden />
          <button id="analysis-source-job" className="tool-button" type="button" hidden />
        </div>
      </div>
      <p id="skipped-steps-notice" className="job-alert" hidden />
      <nav className="detail-tabs" aria-label="任务详情视图">
        {detailViews.map(([key, name, icon]) => (
          <Button key={key} label={name} data-detail-tab={key} aria-pressed={tab === key}
            variant="ghost" icon={<span className="shell-icon" data-ui-icon={icon} />}
            onClick={() => openDetailTab(key)} />
        ))}
      </nav>
      <div className="detail-workbench" data-active-tab={tab}>
        <StructurePanel kind="detail" />
        <section className="detail-content" aria-label="任务结果与分析">
          <div className="detail-panel-body">
            <TrajectoryPanel />
            <ResearchPanel />
            <QualityPanel />
            <PlotsPanel />

            <FilesPanel />

            <OverviewPanel />
          </div>
        </section>
      </div>
      <section id="result-summary" className="result-summary">
        <h3>结果与下一步</h3>
        <Summary />
      </section>
      <details className="organization-panel">
        <summary id="organization-summary">项目、标签与实验备注</summary>
        <form id="organization-form">
          <label>
            研究项目
            <input id="job-project" maxLength="80" list="project-options" />
          </label>
          <label>
            标签
            <input id="job-tags" placeholder="用逗号分隔" />
          </label>
          <label className="wide-field">
            实验备注
            <textarea id="job-notes" maxLength="4000" rows="3" />
          </label>
          <label className="check-row">
            <input id="job-pinned" type="checkbox" />
            置顶任务
          </label>
          <button type="submit" className="tool-button">
            保存实验记录
          </button>
          <p id="organization-draft-status" className="wide-field scientific-note" role="status" hidden />
        </form>
      </details>
      <LogPanel />
    </section>
  );
}
