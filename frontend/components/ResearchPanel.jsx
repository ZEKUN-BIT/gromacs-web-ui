import { useState } from "react";
import { detailTab } from "../view-state.js";
import { createResearch, research } from "../controllers/research.js";
import ResearchReport from "./ResearchReport.jsx";
import ResearchComparison from "./ResearchComparison.jsx";

const modes = { conformation: "构象变化", binding: "配体结合", comparison: "突变体比较" };
export default function ResearchPanel() {
  const tab = detailTab.useValue();
  const [mode, setMode] = useState("conformation");
  const { report, canCreate, message } = research.useValue();
  return (
    <section id="research-panel" data-detail-panel="research" hidden={tab !== "research"}>
      <div className="panel-head">
        <h3>研究分析</h3>
        <button
          id="create-research"
          data-ui-icon="plus"
          type="button"
          className="tool-button"
          disabled={!canCreate}
          onClick={createResearch}
        >
          创建研究分析
        </button>
      </div>
      <nav className="research-tabs" aria-label="研究问题">
        {Object.entries(modes).map(([key, label]) => (
          <button
            key={key}
            type="button"
            data-research-tab={key}
            aria-pressed={mode === key}
            onClick={() => setMode(key)}
          >
            {label}
          </button>
        ))}
      </nav>
      <p id="research-state" role="status">
        {message}
      </p>
      <div id="research-results" hidden={mode === "comparison"}>
        {report && mode !== "comparison" && tab === "research" && (
          <ResearchReport report={report} mode={mode} />
        )}
      </div>
      <ResearchComparison hidden={mode !== "comparison"} />
    </section>
  );
}
