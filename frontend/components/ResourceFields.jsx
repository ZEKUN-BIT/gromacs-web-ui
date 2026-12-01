import Options from "./Options.jsx";
import FieldLabel from "./FieldLabel.jsx";
export default function ResourceFields() {
  return (
    <div className="param-section execution-section" data-compose-panel="resources" data-section="base">
      <fieldset className="base-group">
        <legend data-ui-icon="file">输出与执行</legend>
        <div className="dense-grid">
          <FieldLabel title="mdrun -deffnm：生产 MD 输出文件的统一前缀" helpLabel="输出前缀">
            输出前缀 <small>deffnm</small>
            <input name="production_deffnm" spellCheck="false" defaultValue="md_0_100" />
          </FieldLabel>
          <FieldLabel
            title="独立生产轨迹数量；每个副本从同一平衡结构重新生成独立速度。建议至少 3 个"
            helpLabel="独立副本"
          >
            独立副本 <small>replicas</small>
            <input name="replicas" type="number" min="1" max="16" defaultValue="3" />
          </FieldLabel>
          <FieldLabel
            title="仅供 Dry run 排查；真实模拟必须为 0，避免掩盖拓扑或参数错误"
            helpLabel="警告容忍"
          >
            警告容忍 <small>maxwarn</small>
            <input name="maxwarn" type="number" min="0" max="10" defaultValue="0" />
          </FieldLabel>
        </div>
        <div className="dense-grid execution-options">
          <FieldLabel
            className="check-row"
            title="mdrun -v：在日志中输出详细运行信息"
            helpLabel="mdrun 详细输出"
          >
            <input name="verbose" type="checkbox" />
            <span>mdrun 详细输出</span>
          </FieldLabel>
          <FieldLabel
            className="check-row"
            title="只生成并检查命令链，不真正执行"
            helpLabel="只检查命令（Dry run）"
          >
            <input name="dry_run" type="checkbox" />
            <span>只检查命令（Dry run）</span>
          </FieldLabel>
        </div>
      </fieldset>
      <fieldset className="base-group">
        <legend data-ui-icon="cpu">计算资源</legend>
        <div className="dense-grid">
          <FieldLabel title="mdrun -ntmpi：MPI 进程数；线程并行构建下保持 1" helpLabel="MPI 进程">
            MPI 进程 <small>ntmpi</small>
            <input name="ntmpi" type="number" min="1" defaultValue="1" />
          </FieldLabel>
          <FieldLabel title="mdrun -ntomp：每个 MPI 进程的 OpenMP 线程数" helpLabel="每进程线程">
            每进程线程 <small>ntomp</small>
            <input name="ntomp" type="number" min="1" defaultValue="4" />
          </FieldLabel>
          <FieldLabel
            title="mdrun -pin：把计算线程固定到 CPU 核心；单个专用任务通常选 on"
            helpLabel="CPU 绑定"
          >
            CPU 绑定 <small>pin</small>
            <select name="pin">
              <Options name="default-pin">
                <option value="auto">auto</option>
                <option value="on">on</option>
                <option value="off">off</option>
              </Options>
            </select>
          </FieldLabel>
        </div>
        <div className="dense-grid execution-options">
          <FieldLabel
            className="check-row"
            title="mdrun -nb gpu：把非键相互作用计算卸载到 GPU"
            helpLabel="GPU 非键计算"
          >
            <input name="gpu" type="checkbox" />
            <span>GPU 非键计算</span>
          </FieldLabel>
        </div>
        <div id="resource-advice" className="resource-advice" data-state="neutral" aria-live="polite">
          <span>正在检测本机算力…</span>
          <button id="apply-hardware-recommendation" className="tool-button" type="button">
            应用推荐
          </button>
        </div>
      </fieldset>
    </div>
  );
}
