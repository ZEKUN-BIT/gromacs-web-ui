import { guideView } from "../form-state.js";
export default function WorkflowGuide() {
  const model = guideView.useValue();
  const {
    guide,
    phases = {},
    requirements = [],
    readyCount = 0,
    totalCount = 1,
    readyPercent = 0,
    hint,
  } = model || {};
  return (
    <details
      className="workflow-guide form-disclosure"
      data-compose-panel="inputs"
      id="workflow-guide"
      data-ready={readyCount === totalCount}
    >
      <summary>
        流程与输入检查<span>查看计算步骤和文件要求</span>
      </summary>
      <div className="workflow-guide-body">
        <div className="guide-overview">
          <div>
            <span className="guide-kicker">当前工作流</span>
            <strong id="guide-title">{guide?.title || "蛋白 MD"}</strong>
          </div>
          <div className="readiness-meter" aria-label="输入就绪度">
            <span id="guide-ready">
              输入 {readyCount}/{totalCount}
            </span>
            <div className="guide-bar" aria-hidden="true">
              <i id="guide-bar-fill" style={{ transform: `scaleX(${readyPercent / 100})` }} />
            </div>
          </div>
        </div>
        <details className="workflow-chain">
          <summary>查看计算流程</summary>
          <ol className={`guide-steps${Object.keys(phases).length ? " phased-guide" : ""}`} id="guide-steps">
            {guide?.steps.map((step, i) => (
              <li key={step} className={phases[i] ? "phase-start" : undefined}>
                {phases[i] && <small className="guide-phase-label">{phases[i]}</small>}
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </details>
        <div className="guide-bottom">
          <p className="guide-hint" id="guide-hint">
            {hint || "先把这个流程需要的文件补齐。"}
          </p>
          <div className="guide-requirements" id="guide-requirements">
            {requirements.map((item) => (
              <span key={item.label} className={`requirement-chip ${item.met ? "met" : ""}`}>
                <strong>{item.label}</strong>
                <small>{item.met ? "已就绪" : "待补充"}</small>
              </span>
            ))}
          </div>
        </div>
        <details className="workflow-notes" data-compose-panel="inputs" aria-label="运行前检查">
          <summary className="notes-head">
            <strong>运行前检查</strong>
            <span id="guide-note-title">{guide?.title || "随流程更新"}</span>
          </summary>
          <ul id="guide-notes">
            {guide?.notes?.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      </div>
    </details>
  );
}
