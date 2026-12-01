import WorkbenchHeading from "./WorkbenchHeading.jsx";
import { diffRows } from "../result-state.js";
import Options from "./Options.jsx";
export default function CompareDialog() {
  return (
    <dialog id="job-diff-dialog" className="product-dialog diff-dialog" aria-labelledby="job-diff-title">
      <form method="dialog" className="product-dialog-head">
        <div>
          <WorkbenchHeading icon="diff" id="job-diff-title" tabIndex="-1" autoFocus>
            参数比较
          </WorkbenchHeading>
          <p>只列出两个任务设置不同的参数。</p>
        </div>
        <button type="submit" aria-label="关闭参数比较">
          关闭
        </button>
      </form>
      <div className="diff-targets" role="group" aria-label="选择历史对照任务">
        <label htmlFor="job-diff-target-search">对照任务</label>
        <input
          id="job-diff-target-search"
          type="search"
          maxLength="256"
          placeholder="搜索全部历史任务"
          aria-label="搜索全部历史对照任务"
          autoComplete="off"
        />
        <select id="compare-job-select" className="compact-select" aria-label="选择参数比较任务">
          <Options name="compare-targets" />
        </select>
        <button id="job-diff-more" className="tool-button" type="button" hidden>
          更多任务
        </button>
      </div>
      <div className="diff-toolbar">
        <div className="file-search">
          <span data-ui-icon="search" aria-hidden="true" />
          <input
            id="job-diff-search"
            className="file-filter"
            type="search"
            placeholder="搜索参数名或值"
            aria-label="搜索参数名或值"
            aria-controls="job-diff-rows"
            spellCheck="false"
            autoComplete="off"
          />
          <button
            id="job-diff-clear"
            className="icon-only"
            data-ui-icon="close"
            type="button"
            aria-label="清除参数搜索"
            hidden
          />
        </div>
        <span id="job-diff-status" role="status" />
      </div>
      <div className="diff-scroll" role="region" aria-label="参数差异对照" tabIndex="0">
        <table aria-label="任务参数差异">
          <thead>
            <tr>
              <th scope="col">参数路径</th>
              <th scope="col">
                当前任务
                <strong id="job-diff-left" />
              </th>
              <th scope="col">
                对照任务
                <strong id="job-diff-right" />
              </th>
            </tr>
          </thead>
          <tbody id="job-diff-rows">
            {diffRows.useValue().map(({ path, cells, hidden }) => (
              <tr key={path} hidden={hidden}>
                <th scope="row">{path}</th>
                {cells.map(({ label, unset }, i) => (
                  <td
                    key={i}
                    className={unset ? "diff-unset" : undefined}
                    title={unset ? "该侧没有此参数，或值为 null" : undefined}
                  >
                    {label}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div id="job-diff-empty" className="diff-empty">
          <p id="job-diff-message" />
          <button id="job-diff-retry" type="button" className="tool-button" hidden>
            重新比较
          </button>
          <button id="job-diff-reset" type="button" className="tool-button" hidden>
            清除筛选
          </button>
        </div>
      </div>
    </dialog>
  );
}
