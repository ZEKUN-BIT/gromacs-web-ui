import { useAstryx } from "./use-astryx.js";
import { workspaceView } from "../view-state.js";
import {
  draftConflict,
  inputMapping,
  productAvailability,
  reviewVisible,
  submissionReview,
  validationView,
} from "../form-state.js";

export function InputMapping() {
  const rows = inputMapping.useValue();
  return (
    rows.length > 0 && (
      <details>
        <summary>{rows.length} 个文件已识别 · 查看输入映射</summary>
        <ul>
          {rows.map((role, i) => (
            <li key={i}>{role}</li>
          ))}
        </ul>
      </details>
    )
  );
}
export function SubmissionReview() {
  const rows = submissionReview.useValue();
  const visible = reviewVisible.useValue();
  const workspace = workspaceView.useValue();
  const astryx = useAstryx(visible && workspace === "compose");
  return (
    <section
      id="compose-review"
      className="compose-review"
      aria-labelledby="compose-review-title"
      hidden={!visible}
    >
      <h3 id="compose-review-title">本次任务</h3>
      <div id="compose-review-content">
        {astryx ? (
          <astryx.Metadata
            fields={rows.map(([label, value]) => ({ label, value }))}
            label="提交前核对"
            columns="single"
          />
        ) : (
          <dl>
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <p>提交前可返回任意步骤修改，已填写的内容会保留。</p>
    </section>
  );
}
export function ValidationIssues() {
  const issues = validationView.useValue();
  return (
    issues && (
      <>
        <strong id="submission-errors-title">请检查以下问题</strong>
        <ul>
          {issues.map(({ message, focus }, i) => (
            <li key={i} id={`submission-error-${i}`}>
              {focus ? (
                <button type="button" className="submission-error-link" onClick={focus}>
                  {message}
                </button>
              ) : (
                message
              )}
            </li>
          ))}
        </ul>
      </>
    )
  );
}
export function DraftConflict() {
  const resolve = draftConflict.useValue();
  return (
    resolve && (
      <div id="draft-conflict" className="draft-conflict" role="status">
        <p>检测到另一标签页更新或删除了共享草稿。请先选择要保留的版本。</p>
        <button type="button" className="tool-button" onClick={() => resolve(true)}>
          保存当前参数
        </button>
        <button type="button" className="tool-button" onClick={() => resolve(false)}>
          载入另一标签页草稿
        </button>
      </div>
    )
  );
}
export function ProductAvailability() {
  const notice = productAvailability.useValue();
  return (
    notice && (
      <p id="product-availability" className="product-availability" role="status">
        {notice.message}
        <button
          id="retry-product-initialization"
          type="button"
          className="tool-button"
          onClick={notice.retry}
          disabled={notice.busy}
        >
          重试连接
        </button>
      </p>
    )
  );
}
