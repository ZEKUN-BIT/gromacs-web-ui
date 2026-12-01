import { plotResults } from "../result-state.js";
import { PLOT_COLORS, plotTraces, plotAnnotation, formatPlotValue } from "../controllers/plots.js";
const categoryMeta = {
  structure: [
    "结构稳定性",
    "用于观察整体构象、紧致程度和局部柔性是否进入相对稳定区间。不要只看单条曲线的平台，应结合多项结构指标和轨迹快照。",
  ],
  interaction: [
    "蛋白–配体相互作用",
    "用于检查配体是否保持在口袋，以及距离、接触和氢键是否持续。单个指标稳定不能单独证明结合稳定。",
  ],
  sampling: [
    "构象采样",
    "用于观察主要构象空间的覆盖和构象簇分布。投影图反映的是降维后的相对关系，需要结合代表结构解读。",
  ],
  quality: [
    "运行质控",
    "用于核对温度、压力、密度和能量是否符合预期。运行质控通过是分析结构结果的前提，但不等同于结构已经收敛。",
  ],
};
function PlotCard({ plot, index, jobId, windowed }) {
  return (
    <article className="plot-card">
      <div className="plot-card-head">
        <div>
          <strong>
            {plot.title}
            {plot.traces ? " · 副本对比" : plot.replica != null ? ` · 副本 ${plot.replica}` : ""}
          </strong>
          <small>
            {plot.path} · {plot.sample_count} 个原始数据点
            {plot.sampling === "minmax" && " · 曲线按分桶极值缩减，统计使用全部原始数据"}
          </small>
        </div>
      </div>
      <canvas
        data-plot-index={index}
        data-color-offset={index % PLOT_COLORS.length}
        role="img"
        aria-label={`${plot.title} 数据曲线`}
      />
      <output className="plot-readout" />
      <div className="plot-axis-labels">
        <span>
          <b>X</b>
          {plot.x_label || "X"}
        </span>
        <span>
          <b>Y</b>
          {plot.y_label || "Value"}
        </span>
      </div>
      <div className="plot-statistics">
        <table aria-label={`${plot.title} 统计`}>
          <thead>
            <tr>
              {["曲线", `${windowed ? "区间" : "全程"}均值`, "末值", "原始数据"].map((x) => (
                <th scope="col" key={x}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {plotTraces(plot, index).map((trace, i) => (
              <tr key={i}>
                <th scope="row">
                  <span className="plot-series">
                    <i
                      className={`series-${trace.color}${trace.dash ? " trace-dashed" : ""}`}
                      aria-hidden="true"
                    />
                    <span>
                      {trace.name}
                      {trace.dash && " (虚线)"}
                    </span>
                  </span>
                </th>
                <td>{formatPlotValue(trace.mean)}</td>
                <td>{formatPlotValue(trace.last)}</td>
                <td>
                  <a
                    href={`/api/jobs/${encodeURIComponent(jobId)}/download?path=${encodeURIComponent(trace.path)}`}
                    aria-label={`${trace.name} 下载完整 XVG`}
                    download
                  >
                    XVG
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <aside className="plot-annotation">
        <strong>解读提示</strong>
        <p>{plotAnnotation(plot)}</p>
      </aside>
    </article>
  );
}
export default function PlotResults() {
  const model = plotResults.useValue();
  return (
    <div id="analysis-plots" className="analysis-plots">
      {!model ? (
        <div className="plot-empty">完成模拟或分析后，曲线会显示在这里。</div>
      ) : typeof model === "string" ? (
        model
      ) : (
        <>
          {model.skipped.length ? (
            <details className="plot-truncation-notice">
              <summary>{model.skipped.length} 个文件未完整展示，查看原因</summary>
              <ul>
                {model.skipped.map((file) => (
                  <li key={file.path}>
                    <strong>{file.path}</strong>：{file.reason}
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            model.truncated && (
              <div className="plot-truncation-notice">
                已达到曲线展示数量上限。请选择具体指标或副本，或从输出文件下载原始 XVG。
              </div>
            )
          )}
          {!model.plots.length && (
            <div className="plot-empty">
              <strong>当前筛选范围内暂无曲线</strong>
              <p>区间内需至少两个有效数据点。</p>
            </div>
          )}
          {Object.entries(categoryMeta).map(([category, [title, description]]) => {
            const entries = model.plots
              .map((plot, index) => ({ plot, index }))
              .filter(({ plot }) => (plot.category || "quality") === category);
            return entries.length ? (
              <section key={category} className="plot-category">
                <header>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </header>
                <div className="plot-category-grid">
                  {entries.map(({ plot, index }) => (
                    <PlotCard
                      key={`${model.jobId}:${index}:${plot.path}`}
                      plot={plot}
                      index={index}
                      jobId={model.jobId}
                      windowed={model.windowed}
                    />
                  ))}
                </div>
              </section>
            ) : null;
          })}
        </>
      )}
    </div>
  );
}
