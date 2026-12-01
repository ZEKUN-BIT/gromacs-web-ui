import { useAstryx } from "./use-astryx.js";
import { detailTab, metricValues, workspaceView } from "../view-state.js";

const fields = [
  { id: "job-step", label: "当前步骤" },
  { id: "job-percent", label: "进度" },
  { id: "job-performance", label: "模拟速度" },
  { id: "job-eta", label: "预计剩余" },
];
const empty = Object.fromEntries(fields.map(({ id }) => [id, id === "job-percent" ? "0%" : "-"]));
export default function RunningMetrics() {
  const values = metricValues.useValue() ?? empty;
  const view = workspaceView.useValue(),
    tab = detailTab.useValue();
  const astryx = useAstryx(view === "detail" && tab === "overview");
  return (
    <div id="job-metrics">
      {astryx ? (
        <astryx.Metadata
          label="运行指标"
          fields={fields.map((field) => ({ ...field, value: values[field.id] }))}
        />
      ) : (
        <>
          <div className="metrics-table-head">
            <span>运行指标</span>
            <span>当前值</span>
          </div>
          <div className="metrics-row">
            {fields.map(({ id, label }) => (
              <div key={id}>
                <span>{label}</span>
                <strong id={id}>{values[id]}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
