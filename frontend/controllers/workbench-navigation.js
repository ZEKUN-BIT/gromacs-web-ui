import { sidebarClosed } from "../view-state.js";
import { showWorkspaceView, showDetailTab, state } from "./core.js";
import { renderActiveJob } from "./jobs.js";

export function openWorkspace(view) {
  showWorkspaceView(view);
  if (view === "compose") document.getElementById("manual-compose-title").scrollIntoView({ block: "start" });
  if (view === "detail") { state.artifactKey = ""; void renderActiveJob(); }
}
export function openDetailTab(tab) { showDetailTab(tab); void renderActiveJob(); }
export function setSidebarClosed(closed) {
  sidebarClosed.set(closed);
  document.body.classList.toggle("sidebar-collapsed", closed);
  if (!closed && window.matchMedia("(max-width: 900px)").matches) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

export function toggleSidebar() {
  setSidebarClosed(!sidebarClosed.get());
}
