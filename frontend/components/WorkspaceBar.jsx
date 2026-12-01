import { useEffect } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Kbd } from "@astryxdesign/core/Kbd";
import Options from "./Options.jsx";
import { workspaceView, sidebarClosed } from "../view-state.js";
import { openWorkspace, setSidebarClosed, toggleSidebar } from "../controllers/workbench-navigation.js";

const destinations = [
  { view: "compose", panel: "manual-compose", label: "新建任务", icon: "plus" },
  { view: "detail", panel: "detail-view", label: "任务详情", icon: "layers" },
  { view: "agent", panel: "agent-panel", label: "AI 对话", icon: "network" },
];

export default function WorkspaceBar() {
  const view = workspaceView.useValue();
  const closed = sidebarClosed.useValue();
  useEffect(() => {
    const compact = window.matchMedia("(max-width: 900px)");
    const fitSidebar = () => setSidebarClosed(compact.matches);
    const closeAfterNavigation = () => { if (compact.matches) setSidebarClosed(true); };
    fitSidebar();
    compact.addEventListener("change", fitSidebar);
    window.addEventListener("workspace-view-change", closeAfterNavigation);
    return () => {
      compact.removeEventListener("change", fitSidebar);
      window.removeEventListener("workspace-view-change", closeAfterNavigation);
    };
  }, []);
  function showFilteredTasks() {
    if (window.matchMedia("(max-width: 900px)").matches) setSidebarClosed(false);
  }
  const label = closed ? "展开任务列表" : "收起任务列表";
  return (
    <header className="workspace-bar">
      <div className="workspace-brand">
        <Button
          id="toggle-sidebar"
          label={label}
          title={label}
          variant="ghost"
          isIconOnly
          icon={<span className="shell-icon" data-ui-icon="menu" />}
          aria-controls="task-sidebar"
          aria-expanded={!closed}
          onClick={toggleSidebar}
        />
        <h1 className="workbench-wordmark" aria-label="GROMACS 分子动力学工作台">
          <span className="brand-symbol" data-ui-icon="atom" aria-hidden="true" />
          GROMACS
        </h1>
      </div>
      <nav className="workspace-nav" aria-label="工作区">
        {destinations.map(({ view: destination, panel, label, icon }) => (
          <Button
            key={destination}
            label={label}
            icon={<span className="shell-icon" data-ui-icon={icon} />}
            id={destination === "agent" ? "open-agent" : undefined}
            data-workspace-view={destination}
            data-manual-compose={destination === "compose" ? "" : undefined}
            aria-controls={panel}
            aria-pressed={view === destination}
            variant={view === destination ? "primary" : "ghost"}
            onClick={destination === "agent" ? undefined : () => openWorkspace(destination)}
          />
        ))}
      </nav>
      <select onChange={showFilteredTasks} id="project-filter" aria-label="按研究项目筛选">
        <Options name="project-filter">
          <option value="">全部项目</option>
        </Options>
      </select>
      <div className="workspace-search" data-ui-icon="search">
        <input
          id="job-filter"
          className="job-filter"
          type="search"
          onFocus={showFilteredTasks}
          onInput={showFilteredTasks}
          maxLength="256"
          placeholder="搜索任务、状态或工作流…"
          autoComplete="off"
          spellCheck="false"
          aria-label="搜索全部历史任务"
        />
        <Kbd keys="mod+k" className="search-shortcut" aria-hidden="true" />
      </div>
    </header>
  );
}
