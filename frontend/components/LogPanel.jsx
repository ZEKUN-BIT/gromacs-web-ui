import LogText from "./LogText.jsx";
export default function LogPanel() {
  return (
    <details className="task-log-panel">
      <summary>
        运行日志{" "}
        <code id="terminal-title" className="terminal-title">
          run.log
        </code>
      </summary>
      <div className="log-toolbar" role="group" aria-label="日志工具">
        <div className="log-find">
          <div className="file-search">
            <span data-ui-icon="search" aria-hidden="true" />
            <input
              id="log-search"
              className="file-filter"
              type="search"
              maxLength="256"
              placeholder="在已加载日志中查找"
              aria-label="在已加载日志中查找"
              aria-controls="job-log"
              autoComplete="off"
              spellCheck="false"
            />
            <button
              id="log-clear"
              className="icon-only"
              data-ui-icon="close"
              type="button"
              aria-label="清除日志搜索"
              title="清除搜索（Esc）"
              hidden
            />
          </div>
          <span id="log-count" role="status" />
          <button
            id="log-prev"
            className="tool-button icon-only"
            data-ui-icon="chevron"
            type="button"
            aria-label="上一处匹配"
            title="上一处（Shift+Enter）"
            disabled
          />
          <button
            id="log-next"
            className="tool-button icon-only"
            data-ui-icon="chevron"
            type="button"
            aria-label="下一处匹配"
            title="下一处（Enter）"
            disabled
          />
        </div>
        <div className="log-actions">
          <label className="log-follow" title="关闭后仍接收日志，不影响任务运行">
            <input id="log-follow" type="checkbox" defaultChecked />
            自动跟随
          </label>
          <button id="log-bottom" className="tool-button" type="button" title="滚动到末尾并恢复自动跟随">
            回到最新
          </button>
        </div>
        <div className="log-actions log-export">
          <button
            id="copy-log"
            className="tool-button"
            data-ui-icon="copy"
            type="button"
            title="复制当前已加载的原文"
            disabled
          >
            复制日志
          </button>
          <a id="download-log" className="tool-button" hidden download="run.log">
            下载已保留日志
          </a>
        </div>
      </div>
      <div className="log-notice" id="log-notice" hidden />
      <pre id="job-log" className="terminal" role="region" aria-label="运行日志正文" tabIndex="0">
        <LogText />
      </pre>
    </details>
  );
}
