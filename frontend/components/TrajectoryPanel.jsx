import Options from "./Options.jsx";
import { detailTab } from "../view-state.js";

export default function TrajectoryPanel() {
  const tab = detailTab.useValue();
  return (
    <section
      id="trajectory-panel"
      data-detail-panel="trajectory"
      aria-labelledby="trajectory-title"
      hidden={tab !== "trajectory"}
    >
      <div className="panel-head">
        <h3 id="trajectory-title">轨迹动画</h3>
        <button className="tool-button" type="button" id="traj-refresh">
          刷新文件
        </button>
      </div>
      <p className="field-hint">
        选择轨迹和原子顺序一致的拓扑，查看每个已保存帧。不插值。丝带视图按周期盒拼合分子；原子球视图保留原始坐标。
      </p>
      <div className="trajectory-inputs">
        <label>
          轨迹（XTC / TRR）
          <select id="traj-file" disabled>
            <Options name="traj-file" />
          </select>
        </label>
        <label>
          拓扑（TPR / GRO / PDB）
          <select id="traj-ref" disabled>
            <Options name="traj-ref" />
          </select>
        </label>
        <label>
          显示方式
          <select id="traj-selection">
            <option value="molecular">蛋白丝带 · PET 球棍（隐藏水）</option>
            <option value="auto">原子球 · 自动（优先去水）</option>
            <option value="dry">原子球 · 隐藏水</option>
            <option value="backbone">原子球 · 仅 Cα / P 原子</option>
            <option value="all">原子球 · 全部原子（含水）</option>
          </select>
        </label>
        <button id="traj-load" type="button" className="tool-button" disabled>
          加载动画
        </button>
      </div>
      <p id="traj-status" role="status">
        选择任务后查看可用轨迹。
      </p>
      <div id="traj-player" hidden>
        <div id="traj-canvas" role="img" aria-label="当前轨迹帧的三维原子位置，拖动旋转、滚轮缩放" />
        <div className="trajectory-transport">
          <button type="button" id="traj-prev" className="tool-button">
            上一帧
          </button>
          <button type="button" id="traj-play" className="tool-button">
            播放
          </button>
          <button type="button" id="traj-next" className="tool-button">
            下一帧
          </button>
          <label>
            播放速度
            <select id="traj-speed" defaultValue="5">
              <option value="2">2 帧/秒</option>
              <option value="5">5 帧/秒</option>
              <option value="10">10 帧/秒</option>
            </select>
          </label>
        </div>
        <label className="trajectory-seek">
          跳到指定帧
          <input type="range" id="traj-seek" min="1" max="1" step="1" defaultValue="1" />
        </label>
        <label>
          帧号 <input type="number" id="traj-number" min="1" max="1" step="1" defaultValue="1" />
        </label>
        <output id="traj-stamp" aria-live="off" htmlFor="traj-seek traj-number" />
      </div>
    </section>
  );
}
