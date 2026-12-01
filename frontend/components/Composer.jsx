import WorkbenchHeading from "./WorkbenchHeading.jsx";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import FieldLabel from "./FieldLabel.jsx";
import { DraftConflict, SubmissionReview, ValidationIssues } from "./ComposerFeedback.jsx";
import { CommandPreview } from "./FormPreviews.jsx";
import AnalysisFields from "./AnalysisFields.jsx";
import InputFields from "./InputFields.jsx";
import InteractionFields from "./InteractionFields.jsx";
import LigandFields from "./LigandFields.jsx";
import ParameterFinder from "./ParameterFinder.jsx";
import ProtocolFields from "./ProtocolFields.jsx";
import ResourceFields from "./ResourceFields.jsx";
import StructurePanel from "./StructurePanel.jsx";
import SystemFields from "./SystemFields.jsx";
import TrajectoryFields from "./TrajectoryFields.jsx";
import WorkflowGuide from "./WorkflowGuide.jsx";
import { workspaceView } from "../view-state.js";

export default function Composer() {
  const view = workspaceView.useValue();
  return (
    <section
      id="manual-compose"
      className="run-composer"
      aria-labelledby="manual-compose-title"
      hidden={view !== "compose"}
    >
      <div className="section-head">
        <div>
          <WorkbenchHeading icon="flask" id="manual-compose-title">
            新建模拟任务
          </WorkbenchHeading>
          <p className="section-intro">从结构文件或 TPR 开始，设置模拟参数并检查运行资源。</p>
          <div className="draft-bar">
            <span id="draft-status" role="status" />
            <button
              id="clear-draft"
              className="tool-button icon-only"
              data-ui-icon="trash"
              type="button"
              title="删除已保存草稿"
              aria-label="删除已保存草稿"
            >
              删除已保存草稿
            </button>
          </div>
        </div>
        <ParameterFinder />
      </div>

      <div id="upload-status" className="sync-notice" hidden>
        <span id="upload-message" role="status" aria-live="polite" />
        <button id="cancel-upload" className="tool-button" type="button" hidden>
          取消上传
        </button>
        <button id="resolve-upload" className="tool-button" type="button" hidden>
          核对提交结果
        </button>
      </div>
      <DraftConflict />
      <div className="compose-bench">
        <form id="job-form" className="composer-grid" autoComplete="off">
          <Card className="parameter-column" padding={0}>
            <section
              id="submission-errors"
              className="submission-errors"
              role="alert"
              aria-labelledby="submission-errors-title"
              tabIndex={-1}
              hidden
            >
              <ValidationIssues />
            </section>
            <div className="composer-toolbar">
              <nav className="compose-path" aria-label="创建任务步骤">
                <button type="button" data-compose-anchor="inputs" aria-current="step">
                  <span aria-hidden="true">1</span>体系输入
                </button>
                <button type="button" data-compose-anchor="parameters">
                  <span aria-hidden="true">2</span>模拟设置
                </button>
                <button type="button" data-compose-anchor="resources">
                  <span aria-hidden="true">3</span>检查运行
                </button>
              </nav>
              <div className="view-mode" role="group" aria-label="参数显示方式">
                <button id="guided-mode" type="button" aria-pressed="true">
                  引导视图
                </button>
                <button id="expert-mode" type="button" aria-pressed="false">
                  专业视图
                </button>
              </div>
            </div>

            <div className="column-heading">
              <div>
                <h3 id="compose-stage-title">任务与体系</h3>
                <p id="compose-stage-description">选择输入文件，确认本次模拟的体系条件。</p>
              </div>
            </div>
            <InputFields />

            <SystemFields />

            <WorkflowGuide />

            <ProtocolFields />

            <ResourceFields />

            <LigandFields />

            <TrajectoryFields />

            <AnalysisFields />

            <InteractionFields />

            <FieldLabel
              className="custom-command"
              data-compose-panel="parameters"
              data-section="custom"
              htmlFor="custom-command"
              title="每行一条 gmx 子命令，仅允许常用子命令范围"
              helpLabel="自定义命令"
            >
              自定义命令 <small>custom command</small>
              <textarea
                id="custom-command"
                name="custom_command"
                rows="3"
                spellCheck="false"
                placeholder="gmx energy -f md.edr -o potential.xvg"
              />
            </FieldLabel>
            <p id="compose-stage-empty" className="compose-stage-empty" hidden>
              当前工作流无需额外设置，可继续下一步。
            </p>
            <SubmissionReview />
          </Card>
        </form>
        <div className="submission-bar">
          <div>
            <strong id="submission-summary">请先选择输入文件</strong>
            <small id="submission-readiness" role="status">
              填写必要参数后可提交
            </small>
          </div>
          <div className="compose-actions">
            <Button id="compose-previous" label="上一步" variant="secondary" hidden />
            <Button
              id="compose-next"
              aria-labelledby="compose-next-label"
              label="下一步：模拟设置"
              variant="primary"
            >
              <span id="compose-next-label">下一步：模拟设置</span>
            </Button>
            <Button
              id="submit-job"
              aria-labelledby="submit-job-label"
              label="启动模拟"
              variant="primary"
              hidden
            >
              <span className="button-spinner" aria-hidden="true" />
              <span id="submit-job-label" className="button-label">
                启动模拟
              </span>
            </Button>
          </div>
        </div>
        <StructurePanel kind="compose" />
      </div>
      <details id="start-guide" className="start-guide">
        <summary>
          初次使用？试试教学示例<span>1 ps · 单线程 · 完整流程</span>
        </summary>
        <div className="start-guide-body">
          <ol>
            <li>
              <strong>确认运行环境</strong>
              <span id="onboarding-environment">正在检测计算工具…</span>
            </li>
            <li>
              <strong>体验完整流程</strong>
              <span>1 ps 氩体系，单 CPU 线程，练习提交、查看图表和导出。</span>
            </li>
            <li>
              <strong>开始自己的研究</strong>
              <span>选择输入和协议；教学示例不作为研究参数推荐。</span>
            </li>
          </ol>
          <div className="product-actions">
            <button id="start-example" className="primary-action compact" type="button">
              运行教学示例
            </button>
            <a className="tool-button" href="/static/examples/index.html" target="_blank" rel="noopener">
              查看离线示例结果
            </a>
            <button id="start-own-data" className="tool-button" type="button">
              使用自己的数据
            </button>
          </div>
        </div>
      </details>
      <details className="command-panel">
        <summary>命令预览</summary>
        <div className="panel-head">
          <h3>命令预览</h3>
          <span id="preview-count" className="count-pill">
            0 步
          </span>
        </div>
        <CommandPreview />
      </details>
    </section>
  );
}
