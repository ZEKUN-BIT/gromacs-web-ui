import { Diagnostics } from "./FormPreviews.jsx";
import TaskList from "./TaskList.jsx";
import { sidebarClosed } from "../view-state.js";

export default function Sidebar() {
  const closed = sidebarClosed.useValue();
  return (
    <aside className="rail" id="task-sidebar" aria-label="任务与运行环境" inert={closed}>
      <div className="rail-heading" data-ui-icon="folder">
        <span>项目任务</span>
        <span className="rail-heading-caption">最近更新</span>
      </div>
      <TaskList />
      <div className="rail-footer">
        <section className="status-strip" id="health-card">
          <span className="dot muted" />
          <div>
            <strong>检测中…</strong>
            <small>gmx --version</small>
          </div>
        </section>
        <details className="environment-diagnostics">
          <summary data-ui-icon="activity">运行环境诊断</summary>
          <p className="runtime-location">
            <span>运行目录</span>
            <code id="runtime-path">runtime</code>
          </p>
          <Diagnostics />
        </details>

        <details className="settings-panel">
          <summary data-ui-icon="settings">运行设置</summary>
          <label htmlFor="gmx-bin">gmx 路径</label>
          <div className="inline-edit">
            <input id="gmx-bin" name="gmx-bin" autoComplete="off" spellCheck="false" defaultValue="gmx" />
            <button
              id="save-settings"
              className="icon-button icon-only"
              data-ui-icon="save"
              type="button"
              title="保存设置"
              aria-label="保存设置"
            >
              保存
            </button>
          </div>
          <label
            htmlFor="max-parallel"
            title="同时运行的 GROMACS 任务数；每个任务还会用 ntomp 线程，建议 并发任务数 × ntomp ≤ CPU 核数"
          >
            并发任务数 <small>max parallel</small>
          </label>
          <div className="inline-edit">
            <input id="max-parallel" name="max-parallel" type="number" min="1" max="16" defaultValue="1" />
          </div>
          <label htmlFor="analysis-parallel">每任务分析并发数</label>
          <div className="inline-edit">
            <input
              id="analysis-parallel"
              type="number"
              min="1"
              max="16"
              title="同时读取轨迹的分析进程数；大轨迹或内存较少时建议 1–2"
              defaultValue="2"
            />
          </div>
        </details>

        <div className="rail-tools">
          <button id="open-library" className="tool-button" data-ui-icon="layers" type="button">
            协议模板
          </button>
          <button id="open-storage" className="tool-button storage-open" data-ui-icon="folder" type="button">
            空间管理
          </button>
          <button id="open-help" className="tool-button" data-ui-icon="shield" type="button">
            帮助与诊断
          </button>
        </div>

        <details className="about-project">
          <summary>关于项目</summary>
          <section className="research-signature" aria-label="作者和用途声明">
            <svg
              className="signature-molecule"
              viewBox="0 0 120 120"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            >
              <line x1="32" y1="82" x2="60" y2="56" />
              <line x1="60" y1="56" x2="94" y2="72" />
              <line x1="60" y1="56" x2="70" y2="22" />
              <circle cx="32" cy="82" r="11" />
              <circle cx="60" cy="56" r="14" />
              <circle cx="94" cy="72" r="8" />
              <circle cx="70" cy="22" r="6" />
            </svg>
            <div className="signature-main">
              <span className="signature-mark" aria-hidden="true">
                YZ
              </span>
              <div className="signature-id">
                <span className="signature-kicker">Author</span>
                <strong>yzk</strong>
              </div>
            </div>
            <p className="signature-tag">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9.5 3h5" />
                <path d="M10.5 3v5.8L5 17.5A2.4 2.4 0 0 0 7.2 21h9.6a2.4 2.4 0 0 0 2.2-3.5L13.5 8.8V3" />
                <path d="M7.6 14h8.8" />
              </svg>
              © 2026 yzk ·{" "}
              <a href="/static/licenses/project-MIT.txt" target="_blank" rel="noopener">
                MIT 开源许可
              </a>
            </p>
          </section>
        </details>
      </div>
    </aside>
  );
}
