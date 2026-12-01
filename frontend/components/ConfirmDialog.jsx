import { warningItems } from "../form-state.js";
export default function ConfirmDialog() {
  return (
    <dialog
      id="submit-warning"
      className="confirm-modal"
      aria-labelledby="submit-warning-title"
      aria-describedby="submit-warning-subtitle"
      hidden
    >
      <div className="run-dialog">
        <div className="dialog-head">
          <span id="submit-warning-mark" className="dialog-mark">
            !
          </span>
          <div>
            <strong id="submit-warning-title">提交前确认</strong>
            <small id="submit-warning-subtitle">文件处理记录会写入日志和报告</small>
          </div>
        </div>
        <ul id="submit-warning-list">
          {warningItems.useValue().map((text, i) => (
            <li key={i}>{text}</li>
          ))}
        </ul>
        <div className="dialog-actions">
          <button id="submit-warning-cancel" className="tool-button" type="button">
            返回修改
          </button>
          <button id="submit-warning-confirm" className="primary-action compact" type="button">
            确认提交
          </button>
        </div>
      </div>
    </dialog>
  );
}
