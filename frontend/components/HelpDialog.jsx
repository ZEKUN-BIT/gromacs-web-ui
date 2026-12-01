import WorkbenchHeading from "./WorkbenchHeading.jsx";
export default function HelpDialog() {
  return (
    <dialog id="help-dialog" className="product-dialog help-dialog" aria-labelledby="help-title">
      <form method="dialog" className="product-dialog-head">
        <WorkbenchHeading icon="shield" id="help-title">帮助与运行诊断</WorkbenchHeading>
        <button type="submit" aria-label="关闭帮助">
          关闭
        </button>
      </form>
      <div className="product-actions">
        <a
          className="tool-button"
          href="https://github.com/ZEKUN-BIT/gromacs-web-ui/releases"
          target="_blank"
          rel="noopener"
        >
          下载与版本说明
        </a>
        <a
          className="tool-button"
          href="https://github.com/ZEKUN-BIT/gromacs-web-ui/issues/new/choose"
          target="_blank"
          rel="noopener"
        >
          报告问题
        </a>
      </div>
      <label>
        使用文档
        <select id="help-document">
          <option value="QUICKSTART">第一次使用</option>
          <option value="USAGE">使用与配置</option>
          <option value="WINDOWS">Windows 安装</option>
          <option value="TRAJECTORY-ANALYSIS">轨迹分析</option>
          <option value="RESEARCH-ANALYSIS">研究分析</option>
          <option value="PLOTTING">图表导出</option>
        </select>
      </label>
      <pre id="help-content" tabIndex="0">
        正在读取文档…
      </pre>
      <details>
        <summary>排错与本机使用记录</summary>
        <p>诊断信息仅在本机生成，预览后可自行下载并提供给维护者。</p>
        <div className="product-actions">
          <button id="preview-diagnostics" className="tool-button" type="button">
            预览环境诊断
          </button>
          <button id="download-diagnostics" className="tool-button" type="button" disabled>
            下载诊断 JSON
          </button>
          <button id="show-local-usage" className="tool-button" type="button">
            查看本机使用记录
          </button>
        </div>
        <pre id="diagnostic-preview" tabIndex="0" />
      </details>
    </dialog>
  );
}
