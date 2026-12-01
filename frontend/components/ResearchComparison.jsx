import { lazy, Suspense } from "react";
import {
  catalog,
  comparison,
  changeCatalogPage,
  compareReports,
  searchCatalog,
  selectReports,
} from "../controllers/research.js";
import { downloadJson } from "../controllers/library.js";
import { ResearchTable, Notes, labels, number, valueLabel } from "./ResearchTable.jsx";

const ResidueComparisonTable = lazy(() => import("./ResidueComparisonTable.jsx").catch(() => ({
  default: () => <p role="status">残基表加载失败。可下载下方的完整比较 JSON 查看数据。</p>,
})));

function groupMean(key, { mean, sd }) {
  return valueLabel(key, mean) + (sd == null ? "" : ` ± ${valueLabel(key, sd)}`);
}
function ComparisonResult({ result }) {
  const statuses = { same: "一致", different: "不同", unknown: "记录缺失" };
  return (
    <>
      <Notes items={result.warnings} />
      {result.sources?.length > 0 && (
        <>
          <h4>来源轨迹与实际取样范围</h4>
          <ResearchTable
            headers={["分组", "任务", "任务 ID", "取样帧数", "首末取样时间 (ns)"]}
            rows={result.sources.map((source) => [
              source.group === "reference" ? "参考组" : "对照组",
              source.job.name,
              source.job.id,
              source.frames ?? "未记录",
              source.window_ns ? source.window_ns.map((value) => number(value)).join("–") : "未记录",
            ])}
          />
        </>
      )}
      <p className="research-method">
        差值方向：对照组 − 参考组。组均值对每条轨迹等权，± 为轨迹均值之间的 SD。
      </p>
      <ResearchTable
        headers={[
          "指标",
          `参考组 (n=${result.reference.length})`,
          `对照组 (n=${result.comparison.length})`,
          "差值",
        ]}
        rows={result.metrics.map((row) => [
          labels[row.metric] || row.metric,
          groupMean(row.metric, row.reference),
          groupMean(row.metric, row.comparison),
          valueLabel(row.metric, row.difference),
        ])}
      />
      <section aria-labelledby="residue-comparison-title">
        <h4 id="residue-comparison-title">残基差异</h4>
        {result.residues.length ? (
          <Suspense fallback={<p role="status">正在加载残基表…</p>}>
            <ResidueComparisonTable residues={result.residues} />
          </Suspense>
        ) : <p className="research-empty">没有可比较的对齐残基。</p>}
      </section>
      <details className="research-protocol">
        <summary>模拟条件核对</summary>
        <ResearchTable
          headers={[
            "条件",
            "状态",
            ...result.reference.map((job) => job.name),
            ...result.comparison.map((job) => job.name),
          ]}
          rows={result.protocol.map((row) => [
            row.key,
            statuses[row.status],
            ...row.values.map((value) => String(value ?? "缺失")),
          ])}
        />
      </details>
      <button
        className="tool-button"
        type="button"
        onClick={() => downloadJson("research-comparison.json", result)}
      >
        下载完整比较 JSON
      </button>
    </>
  );
}

function GroupSelect({ group, label, page }) {
  const selected = page[group];
  const ids = selected.map((job) => job.id);
  const chosen = new Set(ids);
  const options = [...selected, ...page.jobs.filter((job) => !chosen.has(job.id))];
  return (
    <label>
      {label}
      <select
        id={`research-${group}`}
        multiple
        size="4"
        required
        aria-label={`${label}任务`}
        value={ids}
        onChange={(event) =>
          selectReports(
            group,
            Array.from(event.target.selectedOptions, (option) => ({ id: option.value, name: option.text })),
          )
        }
      >
        {options.map((job) => (
          <option key={job.id} value={job.id}>
            {job.name || job.id}
          </option>
        ))}
      </select>
    </label>
  );
}
export default function ResearchComparison({ hidden }) {
  const page = catalog.useValue();
  const { result, busy, error } = comparison.useValue();
  return (
    <section id="research-comparison" hidden={hidden}>
      <form
        id="research-compare-form"
        onSubmit={(event) => {
          event.preventDefault();
          compareReports();
        }}
      >
        <div className="research-table-tools">
          <label>
            搜索全部研究报告
            <input
              id="research-catalog-search"
              type="search"
              maxLength="256"
              placeholder="任务名或 ID"
              onChange={(event) => searchCatalog(event.target.value)}
            />
          </label>
          <div className="research-pager">
            <button
              id="research-catalog-previous"
              type="button"
              className="tool-button"
              disabled={!page.offset}
              onClick={() => changeCatalogPage(-1)}
            >
              上一页
            </button>
            <span id="research-catalog-status" role="status">
              {page.message}
            </span>
            <button
              id="research-catalog-next"
              type="button"
              className="tool-button"
              disabled={!page.hasMore}
              onClick={() => changeCatalogPage(1)}
            >
              下一页
            </button>
          </div>
        </div>
        <div className="analysis-input-grid">
          <GroupSelect group="reference" label="参考组" page={page} />
          <GroupSelect group="other" label="对照组" page={page} />
        </div>
        <button type="submit" className="tool-button" disabled={busy}>
          比较研究结果
        </button>
      </form>
      <p id="research-compare-error" className="job-alert" role="status" hidden={!error}>
        {error}
      </p>
      <div id="research-compare-results">
        {busy ? "正在对齐残基并比较…" : result && <ComparisonResult result={result} />}
      </div>
    </section>
  );
}
