import { useEffect, useMemo, useState } from "react";
import { useAstryx } from "./use-astryx.js";
import ResearchChart from "./ResearchChart.jsx";
import { ResearchTable, Notes, labels, number, valueLabel, fileLink } from "./ResearchTable.jsx";

const residueViews = new Map();
function Provenance({ report }) {
  const astryx = useAstryx(true);
  const window = report.window_ns.map((value) => number(value)).join("–");
  const fields = [
    { label: "取样帧数", value: report.frames },
    { label: "取样时间 (ns)", value: window },
    { label: "拟合组", value: report.fit_group },
  ];
  return (
    <div className="research-provenance">
      {astryx ? (
        <astryx.Metadata fields={fields} label="研究取样信息" />
      ) : (
        <span>
          {report.frames} 帧 · {window} ns · 拟合组 {report.fit_group}
        </span>
      )}
      <a className="tool-button" href={fileLink(report.job.id, "research-report.json")}>
        报告 JSON
      </a>
      <a className="tool-button" href={fileLink(report.job.id, "research-residues.tsv")}>
        残基 TSV
      </a>
    </div>
  );
}

function Residues({ residues, binding, viewKey }) {
  const metric = binding ? "contact_occupancy" : "rmsf_nm";
  const [view, setView] = useState(() => residueViews.get(viewKey) ?? { page: 0, search: "", sort: metric });
  const rows = useMemo(() => {
    const query = view.search.trim().toLowerCase();
    const filtered = residues.filter((row) =>
      `${row.chain} ${row.resid}${row.icode || ""} ${row.resname}`.toLowerCase().includes(query),
    );
    if (view.sort !== "sequence") filtered.sort((a, b) => (b[view.sort] ?? -1) - (a[view.sort] ?? -1));
    return filtered;
  }, [residues, view.search, view.sort]);
  const pages = Math.max(1, Math.ceil(rows.length / 50));
  const page = Math.min(view.page, pages - 1);
  useEffect(() => {
    residueViews.delete(viewKey);
    residueViews.set(viewKey, { ...view, page });
    if (residueViews.size > 24) residueViews.delete(residueViews.keys().next().value);
  }, [viewKey, view, page]);
  return (
    <section className="research-residues">
      <div className="research-table-tools">
        <label>
          残基筛选
          <input
            type="search"
            aria-label="筛选研究残基"
            placeholder="链 / 残基编号 / 名称"
            value={view.search}
            onChange={(event) => setView({ ...view, page: 0, search: event.target.value })}
          />
        </label>
        <label>
          排序
          <select
            aria-label="研究残基排序"
            value={view.sort}
            onChange={(event) => setView({ ...view, page: 0, sort: event.target.value })}
          >
            <option value={metric}>{binding ? "接触占有率" : "RMSF"}</option>
            <option value="displacement_nm">前后段位移</option>
            <option value="sequence">序列顺序</option>
          </select>
        </label>
      </div>
      <div className="research-residue-rows">
        <ResearchTable
          headers={[
            "链:残基",
            "名称",
            "RMSF (nm)",
            "前后段位移 (nm)",
            ...(binding ? ["接触占有率 (%)"] : []),
          ]}
          rows={rows
            .slice(page * 50, (page + 1) * 50)
            .map((row) => [
              `${row.chain}:${row.resid}${row.icode || ""}`,
              row.resname,
              number(row.rmsf_nm),
              number(row.displacement_nm),
              ...(binding
                ? [number(row.contact_occupancy == null ? null : row.contact_occupancy * 100, 1)]
                : []),
            ])}
        />
      </div>
      <div className="research-pager">
        <button
          type="button"
          className="tool-button"
          data-page="prev"
          disabled={!page}
          onClick={() => setView({ ...view, page: page - 1 })}
        >
          上一页
        </button>
        <span role="status">
          {page + 1} / {pages} · {rows.length} 个残基
        </span>
        <button
          type="button"
          className="tool-button"
          data-page="next"
          disabled={page === pages - 1}
          onClick={() => setView({ ...view, page: page + 1 })}
        >
          下一页
        </button>
      </div>
    </section>
  );
}

export default function ResearchReport({ report, mode }) {
  const binding = mode === "binding";
  const ligand = report.binding;
  const keys = binding
    ? Object.keys(report.summary).filter((key) => !key.startsWith("ca_"))
    : ["ca_rmsd_nm", "ca_rg_nm"];
  const viewKey = `${report.job.id}:${mode}`;
  return (
    <>
      <Provenance report={report} />
      <Notes items={report.warnings} />
      {binding && !ligand ? (
        <p className="research-empty">当前报告未指定配体索引组。</p>
      ) : (
        <>
          <ResearchTable
            headers={["指标", "均值", "帧分布 P05–P95", "后 1/4 − 前 1/4"]}
            rows={keys.map((key) => {
              const item = report.summary[key];
              return [
                labels[key] || key,
                valueLabel(key, item.mean),
                `${valueLabel(key, item.p05)} – ${valueLabel(key, item.p95)}`,
                valueLabel(key, item.late_minus_early),
              ];
            })}
          />
          <div className="research-charts">
            {keys
              .filter((key) => key.endsWith("rmsd_nm"))
              .map((key) => (
                <ResearchChart
                  key={key}
                  title={`${labels[key]} · 时间 ns`}
                  data={{
                    title: labels[key],
                    x_label: "Time (ns)",
                    y_label: "RMSD (nm)",
                    series: [labels[key]],
                    points: report.timeseries.time_ns.map((time, i) => [time, report.timeseries[key][i]]),
                  }}
                />
              ))}
            {!binding && (
              <ResearchChart
                isScatter
                title={`PCA · PC1 ${number(report.pca.explained_variance[0] * 100, 1)}% / PC2 ${number(report.pca.explained_variance[1] * 100, 1)}% · 坐标 nm`}
                data={report.pca.projection_nm}
              />
            )}
          </div>
          <p className="research-method">
            {binding
              ? `配体 ${ligand.resname} · ${ligand.heavy_atoms} 个重原子 · 接触阈值 ${number(ligand.cutoff_nm, 2)} nm · 任意蛋白接触帧比例 ${number(ligand.contact_frame_fraction * 100, 1)}%。初始口袋含 ${ligand.initial_contact_residues} 个接触残基。占有率不等同于亲和力或结合自由能。`
              : "PCA：前 20% 圆点，中间 60% 方点，后 20% 三角；基于本轨迹的蛋白拟合 C-alpha 坐标。残基位移为前后各 20% 帧的平均位置之差。"}
          </p>
          <Residues key={viewKey} viewKey={viewKey} residues={report.residues} binding={binding} />
          <p className="research-method">
            P05–P95 是帧分布范围，不是置信区间。拟合参考为所选区间的第一帧，单条轨迹不能证明构象或结合已收敛。
          </p>
        </>
      )}
    </>
  );
}
