import { FileResults } from "./JobResults.jsx";
import { detailTab } from "../view-state.js";

export default function FilesPanel() {
  const tab = detailTab.useValue();
  return (
    <div className="panel files-panel" data-detail-panel="files" hidden={tab !== "files"}>
      <div className="panel-head">
        <h3>输出文件</h3>
        <div className="panel-tools file-tools">
          <div className="file-search">
            <span data-ui-icon="search" aria-hidden="true" />
            <input
              id="file-filter"
              className="file-filter"
              type="search"
              maxLength="256"
              placeholder="搜索文件名或路径"
              autoComplete="off"
              spellCheck="false"
              aria-label="搜索输出文件"
              aria-controls="output-files"
            />
            <button
              id="clear-file-filter"
              className="icon-only"
              data-ui-icon="close"
              type="button"
              aria-label="清除文件搜索"
              title="清除文件搜索"
              hidden
            />
          </div>
          <span id="file-count" className="count-pill" role="status">
            0 个
          </span>
        </div>
      </div>
      <FileResults />
      <nav id="file-pagination" className="research-pager" aria-label="输出文件分页" hidden>
        <button id="files-previous" className="tool-button" type="button">
          上一页
        </button>
        <span id="files-page-status" role="status" />
        <button id="files-next" className="tool-button" type="button">
          下一页
        </button>
      </nav>
    </div>
  );
}
