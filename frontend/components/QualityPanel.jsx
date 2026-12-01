import { QualityResults } from "./JobResults.jsx";
import { detailTab } from "../view-state.js";

export default function QualityPanel() {
  const tab = detailTab.useValue();
  return (
    <section className="quality-panel" data-detail-panel="quality" hidden={tab !== "quality"}>
      <div className="panel-head">
        <h3>质量检查与采样报告</h3>
      </div>
      <QualityResults />
    </section>
  );
}
