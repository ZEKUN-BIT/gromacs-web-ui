import { plotOptions } from "../result-state.js";
import PlotResults from "./PlotResults.jsx";
import { detailTab } from "../view-state.js";

export default function PlotsPanel() {
  const { metrics = [], replicas = [] } = plotOptions.useValue();
  const tab = detailTab.useValue();
  return (
    <div className="panel plots-panel" data-detail-panel="plots" hidden={tab !== "plots"}>
      <div className="panel-head">
        <div>
          <h3>分析图谱</h3>
          <p>从任务产生的 XVG 数据绘制；每张图可下载原始数据</p>
        </div>
        <div className="panel-tools">
          <a
            id="download-plots"
            className="tool-button"
            href="#"
            title="最多 100 个文件、共 100 MiB；超限文件可在输出文件中单独下载"
            hidden
          >
            打包下载 XVG
          </a>
          <span id="plot-count" className="count-pill">
            0 张
          </span>
        </div>
      </div>
      <form id="plot-controls" className="plot-controls">
        <label>
          指标
          <select id="plot-metric">
            <option value="">全部指标</option>
            {metrics.map((value) => (
              <option value={value} key={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          副本
          <select id="plot-replica">
            <option value="">全部副本</option>
            {replicas.map((value) => (
              <option value={value} key={value}>
                副本 {value}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="plot-mode">
          <legend>显示方式</legend>
          <label>
            <input type="radio" name="plot-mode" value="separate" defaultChecked />
            <span>分开</span>
          </label>
          <label>
            <input type="radio" name="plot-mode" value="overlay" />
            <span>叠加</span>
          </label>
        </fieldset>
        <label>
          开始 ns
          <input id="plot-begin" type="number" min="0" step="any" placeholder="全部" />
        </label>
        <label>
          结束 ns
          <input id="plot-end" type="number" min="0" step="any" placeholder="全部" />
        </label>
        <button type="submit" className="tool-button">
          应用区间
        </button>
        <button type="reset" className="tool-button">
          重置筛选
        </button>
      </form>
      <p id="plot-filter-error" className="job-alert" role="status" hidden />
      <p id="plot-window-notice" className="plot-window-notice" hidden>
        当前仅显示所选时间区间，RMSF 等非时间轴图不参与区间筛选。
      </p>
      <PlotResults />
    </div>
  );
}
