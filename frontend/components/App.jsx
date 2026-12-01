import { ProductAvailability } from "./ComposerFeedback.jsx";
import Options from "./Options.jsx";
import AgentPanel from "./AgentPanel.jsx";
import AgentSettings from "./AgentSettings.jsx";
import AnalysisDialog from "./AnalysisDialog.jsx";
import CompareDialog from "./CompareDialog.jsx";
import Composer from "./Composer.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import FieldHelpDialog from "./FieldHelpDialog.jsx";
import HelpDialog from "./HelpDialog.jsx";
import ProtocolLibrary from "./ProtocolLibrary.jsx";
import Sidebar from "./Sidebar.jsx";
import StorageDialog from "./StorageDialog.jsx";
import TaskDetail from "./TaskDetail.jsx";
import WorkspaceBar from "./WorkspaceBar.jsx";
import { workspaceView } from "../view-state.js";

export default function App() {
  const view = workspaceView.useValue();
  return (
    <>
      <WorkspaceBar />
      <div className="app-shell">
        <Sidebar />

        <main className="workspace">
          <ProductAvailability />
          <div id="task-sync-notice" className="sync-notice" hidden>
            <span id="task-sync-message" role="status" aria-live="polite" />
            <button id="retry-task-sync" className="tool-button" type="button">
              重新连接
            </button>
          </div>
          <section className="run-composer" id="compose-view" hidden={view === "detail"}>
            <AgentPanel />
            <Composer />
          </section>

          <TaskDetail />
        </main>
      </div>

      <AnalysisDialog />
      <StorageDialog />
      <div id="toast" className="toast" role="status" aria-live="polite" />
      <ConfirmDialog />
      <datalist id="project-options">
        <Options name="project-options" />
      </datalist>
      <AgentSettings />
      <ProtocolLibrary />
      <CompareDialog />

      <HelpDialog />
      <FieldHelpDialog />
    </>
  );
}
