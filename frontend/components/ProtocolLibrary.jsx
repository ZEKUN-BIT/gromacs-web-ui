import WorkbenchHeading from "./WorkbenchHeading.jsx";
import Options from "./Options.jsx";
export default function ProtocolLibrary() {
  return (
    <dialog id="library-dialog" className="product-dialog" aria-labelledby="library-title">
      <form method="dialog" className="product-dialog-head">
        <WorkbenchHeading icon="layers" id="library-title">协议模板</WorkbenchHeading>
        <button type="submit" aria-label="关闭协议模板">
          关闭
        </button>
      </form>
      <p>保存可复用的参数。输入文件、执行工具路径与配体电荷确认需在使用时重新选择。</p>
      <div className="template-picker">
        <label htmlFor="template-select">
          已保存版本
          <select id="template-select">
            <Options name="template-select">
              <option value="">暂无模板</option>
            </Options>
          </select>
        </label>
        <label className="tool-button import-template" data-ui-icon="upload">
          导入模板
          <input id="import-template" type="file" accept=".json,application/json" />
        </label>
      </div>
      <article id="template-details" className="protocol-card" aria-labelledby="template-card-title" hidden>
        <header className="protocol-heading">
          <span className="protocol-mark" data-ui-icon="layers" aria-hidden="true" />
          <div>
            <h3 id="template-card-title" />
            <span id="template-workflow" />
          </div>
          <span id="template-revision" className="protocol-revision" />
        </header>
        <dl className="protocol-facts">
          <dt>适用范围</dt>
          <dd id="template-scope" />
          <dt>协议来源</dt>
          <dd id="template-origin" />
          <dt id="template-note-label">说明</dt>
          <dd id="template-note" />
        </dl>
        <div className="product-actions protocol-actions">
          <button
            id="apply-template"
            className="primary-action compact"
            data-ui-icon="copy"
            type="button"
            disabled
          >
            应用到新任务
          </button>
          <button id="export-template" className="tool-button" data-ui-icon="file" type="button" disabled>
            导出 JSON
          </button>
          <button id="delete-template" className="danger-action" data-ui-icon="trash" type="button" disabled>
            删除此版本
          </button>
        </div>
      </article>
      <div id="template-empty" className="protocol-empty" hidden>
        <span className="protocol-mark" data-ui-icon="layers" aria-hidden="true" />
        <div>
          <strong>还没有协议模板</strong>
          <p>可以导入已有模板，或在下方把当前表单保存为第一版。</p>
        </div>
      </div>
      <details>
        <summary>把当前表单保存为模板</summary>
        <form id="template-form">
          <label>
            模板名称
            <input id="template-name" required maxLength="80" />
          </label>
          <label>
            适用体系与限制
            <input
              id="template-applicability"
              maxLength="500"
              placeholder="例如 可溶性蛋白；不适用于膜体系"
            />
          </label>
          <label>
            协议来源
            <input id="template-source" maxLength="500" placeholder="文献、实验室协议或版本说明" />
          </label>
          <label>
            说明
            <textarea id="template-description" rows="3" maxLength="1000" />
          </label>
          <button className="primary-action compact" data-ui-icon="save" type="submit">
            保存为新版本
          </button>
        </form>
      </details>
      <p id="template-error" className="product-error" role="status" />
    </dialog>
  );
}
