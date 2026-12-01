import { useState } from "react";
import { fileResults, qualityResults, resultSummary } from "../result-state.js";

function Retry({ model }) {
  const [busy, setBusy] = useState(false);
  async function retry() {
    setBusy(true);
    try {
      await model.retry();
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <p role="alert">{model.error}</p>
      <button type="button" className="tool-button" disabled={busy} aria-busy={busy} onClick={retry}>
        重试加载文件
      </button>
    </>
  );
}
function EmptyFiles({ model }) {
  const filtered = model?.filtered;
  return (
    <div className="file-empty">
      <span className="empty-job-icon" data-ui-icon={filtered ? "search" : "folder"} aria-hidden="true" />
      <strong>{!model ? "未选择任务" : filtered ? "没有匹配的输出文件" : "暂无输出文件"}</strong>
      <small>
        {!model
          ? "选择任务后，可在这里查看它的输出文件。"
          : !filtered
            ? "这个任务还没有可下载的文件。"
            : model.truncated
              ? "仅搜索已载入的文件。试试其他文件名或路径。"
              : "试试其他文件名或路径，或清除筛选查看全部文件。"}
      </small>
      {filtered && (
        <button type="button" className="tool-button" data-clear-file-filter="">
          清除筛选
        </button>
      )}
    </div>
  );
}
export function FileResults() {
  const model = fileResults.useValue();
  return (
    <div id="output-files" className="output-files">
      {model?.error ? (
        <Retry model={model} />
      ) : !model?.groups ? (
        <EmptyFiles model={model} />
      ) : (
        model.groups.map((group) => (
          <details
            key={`${model.jobId}:${group.key}`}
            className="file-group"
            data-group={group.key}
            open={Boolean(model.query) || group.key === "structure"}
          >
            <summary>
              <span>{group.label}</span>
              <small>{group.files.length} 个</small>
            </summary>
            <div className="file-group-list">
              {group.files.map((file) => (
                <div className="file-row" key={file.path}>
                  <i className="file-ext" data-ext={file.ext}>
                    {file.ext}
                  </i>
                  <a
                    href={`/api/jobs/${encodeURIComponent(model.jobId)}/download?path=${encodeURIComponent(file.path)}`}
                    title={`下载 ${file.path}`}
                  >
                    {file.path}
                  </a>
                  <span>{file.sizeLabel}</span>
                </div>
              ))}
            </div>
          </details>
        ))
      )}
    </div>
  );
}
function QualityReport({ item }) {
  const r = item.report;
  if (item.note) return <p>{item.note}</p>;
  return (
    <details className="quality-report" open>
      <summary>{item.path}</summary>
      {r?.series ? (
        <>
          <p>
            <strong>{r.status}</strong> · 目标温度 {r.target_temperature ?? "未记录"} K ·{" "}
            {r.target_source_mdp || "旧任务参数"}
          </p>
          <div className="report-table-scroll">
            <table>
              <thead>
                <tr>
                  {["指标", "均值", "首尾窗口差", "样本数"].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(r.series).map(([name, s]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{Number(s.mean).toPrecision(6)}</td>
                    <td>{Number(s.drift).toPrecision(4)}</td>
                    <td>{s.samples}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>{r.failures?.join("；")}</p>
        </>
      ) : (
        <pre>{item.raw}</pre>
      )}
      <a href={item.url} download>
        下载报告
      </a>
    </details>
  );
}
export function QualityResults() {
  const model = qualityResults.useValue();
  return (
    <div id="quality-reports">
      {typeof model === "string" ? (
        model
      ) : model.error ? (
        <Retry model={model} />
      ) : model.reports.length ? (
        <>
          {model.total > model.reports.length && <p>显示 {model.reports.length} / {model.total} 份报告，其余可在“输出文件”中查看。</p>}
          {model.reports.map((item) => <QualityReport key={model.jobId + ":" + item.path} item={item} />)}
        </>
      ) : (
        <p>尚未生成质量报告。</p>
      )}
    </div>
  );
}
export function Summary() {
  const model = resultSummary.useValue(),
    s = model?.summary,
    source = s?.analysis_source?.job_id || s?.cloned_from;
  return (
    <div id="result-summary-content">
      {!s ? (
        model
      ) : (
        <>
          <strong>{model.label}</strong>
          <p>
            {s.input_count} 个输入文件 · {s.manifest ? "已记录实验清单与输入哈希" : "此任务未记录实验清单"}
          </p>
          <ul className="quality-summary-list">
            {s.quality.length ? (
              s.quality.map((item) => (
                <li key={item.file}>
                  <strong>{item.file}</strong>
                  <span>{item.status}</span>
                  {item.notes?.length > 0 && <p>{item.notes.join("；")}</p>}
                </li>
              ))
            ) : (
              <li>尚无可读取的质量检查报告。可使用“继续分析”或“研究分析”生成相应结果。</li>
            )}
          </ul>
          <p className="scientific-note">
            程序执行完成、质量检查结果与科学结论分别判断；采样充分性仍需结合研究问题复核。
          </p>
          {source && (
            <button
              className="tool-button"
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-source-job", { detail: source }))}
            >
              {s.analysis_source ? "查看分析来源任务" : "查看复制来源任务"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
