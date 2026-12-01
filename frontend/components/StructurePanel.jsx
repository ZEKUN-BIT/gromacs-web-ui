import { chainLegends } from "../result-state.js";
import Options from "./Options.jsx";
export default function StructurePanel({ kind }) {
  const input = kind === "compose",
    label = input ? "输入结构" : "任务结构";
  const chains = chainLegends[`${kind}-structure`].useValue();
  return (
    <section
      id={`${kind}-structure`}
      className="structure-viewer"
      data-state="empty"
      aria-label={`${label}三维预览`}
    >
      <div className="structure-head">
        <span data-ui-icon="atom">{label}</span>
        {!input && (
          <span className="structure-empty-note" role="status">
            暂无 PDB/GRO 文件，生成后可在这里预览。
          </span>
        )}
        <select data-structure-file="" aria-label={`选择${label}文件`} disabled>
          <Options name={`${kind}-structure`}>
            <option value="">暂无结构文件</option>
          </Options>
        </select>
        <button
          type="button"
          className="tool-button structure-export"
          data-structure-export=""
          aria-label={`导出${label} PNG`}
          title="按当前视角导出 PNG（长边 4096 像素）"
          disabled
        >
          导出 PNG
        </button>
        {input ? (
          <button
            type="button"
            className="tool-button icon-only"
            data-structure-add=""
            data-ui-icon="upload"
            aria-label="选择输入文件"
            title="选择输入文件"
          >
            选择文件
          </button>
        ) : (
          <button
            type="button"
            className="tool-button icon-only"
            data-structure-refresh=""
            data-ui-icon="retry"
            aria-label="刷新任务结构"
            title="刷新任务结构"
          >
            刷新结构
          </button>
        )}
      </div>
      <div className="structure-stage">
        <div
          className="structure-canvas"
          data-structure-canvas=""
          role="img"
          aria-label={`${label}三维显示区`}
          tabIndex="-1"
        />
        <div className="structure-overlay" data-structure-overlay="">
          <svg className="structure-illustration" viewBox="0 0 280 196" aria-hidden="true" focusable="false">
            <use href="/static/illustrations/workbench.svg#simulation-cell" />
          </svg>
          <span className="structure-empty-mark" data-ui-icon="atom" aria-hidden="true" />
          {input && <strong className="structure-prompt">预览分子结构</strong>}
          <p data-structure-message="" role="status">
            {input ? "添加 PDB 或 GRO 文件，查看三维构象。" : "选择任务后查看结构"}
          </p>
          {input && (
            <button
              type="button"
              className="primary-action compact"
              data-structure-add=""
              data-structure-empty-add=""
            >
              选择结构文件
            </button>
          )}
          <button type="button" className="tool-button" data-structure-retry="" hidden>
            重试预览
          </button>
        </div>
        <div className="structure-controls">
          <select data-structure-style="" aria-label={`${label}显示方式`} disabled>
            <option value="cartoon">卡通</option>
            <option value="stick">球棍</option>
            <option value="line">线框</option>
          </select>
          <div className="structure-camera" role="group" aria-label={`${label}视角`}>
            <button
              type="button"
              data-structure-action="out"
              aria-label={`缩小${label}`}
              title="缩小"
              disabled
            >
              −
            </button>
            <button
              type="button"
              data-structure-action="in"
              aria-label={`放大${label}`}
              title="放大"
              disabled
            >
              +
            </button>
            <button
              type="button"
              data-structure-action="fit"
              data-ui-icon="retry"
              className="icon-only"
              aria-label={`重置${label}视角`}
              title="重置视角"
              disabled
            >
              重置
            </button>
          </div>
        </div>
        <div className="structure-chains" data-structure-chains="" role="group" aria-label="链颜色">
          {chains.map(([name, color]) => (
            <span key={name}>
              <i style={{ backgroundColor: color }} />
              {name ? `链 ${name}` : "未标注链"}
            </span>
          ))}
        </div>
      </div>
      <div className="structure-footer">
        <span data-structure-summary="" role="status">
          PDB / GRO
        </span>
        <span>拖动旋转 · 滚轮缩放</span>
      </div>
    </section>
  );
}
