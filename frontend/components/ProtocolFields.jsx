import FieldLabel from "./FieldLabel.jsx";
import { ProtocolPreview } from "./FormPreviews.jsx";
export default function ProtocolFields() {
  return (
    <div className="param-section mdp-section" data-compose-panel="parameters" data-section="mdp">
      <div className="collapsible-head">
        <div>
          <div className="section-label" data-ui-icon="sliders">
            模拟协议
          </div>
          <small id="mdp-panel-state">使用原始模板</small>
        </div>
        <button
          id="mdp-panel-toggle"
          className="tool-button"
          data-ui-icon="settings"
          type="button"
          aria-expanded="false"
          aria-controls="mdp-panel-body"
        >
          高级参数
        </button>
      </div>
      <div className="dense-grid execution-options protocol-options">
        <FieldLabel
          className="check-row"
          title="默认不需要。仅在直接 NPT 出现异常盒子振荡、压力极端或结构仍不稳定时，临时加入位置限制 NVT 预平衡"
          helpLabel="先做 NVT（异常时补救）"
        >
          <input name="pre_nvt" type="checkbox" />
          <span>先做 NVT（异常时补救）</span>
        </FieldLabel>
        <FieldLabel
          className="check-row"
          title="位置限制 NPT 后再进行一段无位置限制 NPT，通过质量门后才进入生产阶段"
          helpLabel="解除限制后再平衡"
        >
          <input name="release_restraints" type="checkbox" defaultChecked />
          <span>解除限制后再平衡</span>
        </FieldLabel>
      </div>
      <div className="mdp-toolbar">
        <FieldLabel
          className="check-row"
          title="只修改本次任务目录中的 MDP 副本，不修改 mdp/protein 或 mdp/complex 模板"
          helpLabel="自定义协议参数"
        >
          <input name="mdp_override_enabled" type="checkbox" />
          <span>自定义协议参数</span>
        </FieldLabel>
      </div>
      <div className="dense-grid">
        <FieldLabel title="mdp dt：积分步长；h-bonds 约束常用 0.002" helpLabel="时间步 ps">
          时间步 ps <small>dt</small>
          <input name="mdp_dt_ps" type="number" step="0.001" min="0.0001" placeholder="0.002" />
        </FieldLabel>
        <FieldLabel title="按 dt 换算 nvt.mdp 的 nsteps" helpLabel="NVT 时长 ns">
          NVT 时长 ns <small>nvt nsteps</small>
          <input name="mdp_nvt_ns" type="number" step="0.01" min="0" placeholder="0.1" />
        </FieldLabel>
        <FieldLabel
          title="按 dt 换算 npt.mdp 的 nsteps；默认同时用于位置限制和解除限制后的两个 NPT 阶段"
          helpLabel="每段 NPT 时长 ns"
        >
          每段 NPT 时长 ns <small>npt nsteps</small>
          <input name="mdp_npt_ns" type="number" step="0.01" min="0" placeholder="0.1" />
        </FieldLabel>
        <FieldLabel title="按 dt 换算 md.mdp 的 nsteps" helpLabel="生产时长 ns">
          生产时长 ns <small>md nsteps</small>
          <input name="mdp_md_ns" type="number" step="1" min="0" placeholder="100" />
        </FieldLabel>
        <FieldLabel title="ref_t / gen_temp：温控目标温度与初速生成温度" helpLabel="温度 K">
          温度 K <small>ref_t / gen_temp</small>
          <input name="mdp_temperature_k" type="number" step="1" min="1" placeholder="300" />
        </FieldLabel>
        <FieldLabel title="ref_p：压控目标压强" helpLabel="压强 bar">
          压强 bar <small>ref_p</small>
          <input name="mdp_pressure_bar" type="number" step="0.1" min="0" placeholder="1.0" />
        </FieldLabel>
      </div>
      <ProtocolPreview />
      <div id="mdp-panel-body" className="collapsible-body" hidden>
        <div className="dense-grid">
          <FieldLabel className="span-2" title="tc-grps：两个温控组，空格分隔" helpLabel="温控组">
            温控组 <small>tc-grps</small>
            <input
              name="mdp_tc_grps"
              placeholder="Protein Water_and_Ions 或 Protein_Lig Water_and_Ions"
              spellCheck="false"
            />
          </FieldLabel>
          <FieldLabel title="tau_t：温控耦合时间常数" helpLabel="温控时间 ps">
            温控时间 ps <small>tau_t</small>
            <input name="mdp_tau_t_ps" type="number" step="0.1" min="0" placeholder="0.1" />
          </FieldLabel>
          <FieldLabel title="grompp 的 define 宏：-DPOSRES 启用位置限制" helpLabel="平衡限制宏">
            平衡限制宏 <small>define</small>
            <select name="mdp_define_equil">
              <option value="">保持模板</option>
              <option value="-DPOSRES">-DPOSRES</option>
              <option value="-DPOSRES -DPOSRES_LIG">-DPOSRES -DPOSRES_LIG</option>
              <option value="__none__">移除 define</option>
            </select>
          </FieldLabel>
          <FieldLabel title="nvt.mdp 的 gen_vel：是否生成初始速度" helpLabel="NVT 速度生成">
            NVT 速度生成 <small>gen_vel</small>
            <select name="mdp_gen_vel">
              <option value="">保持模板</option>
              <option value="yes">yes</option>
              <option value="no">no</option>
            </select>
          </FieldLabel>
          <FieldLabel title="pcoupl：平衡阶段的压控算法" helpLabel="压控方式">
            压控方式 <small>pcoupl</small>
            <select name="mdp_pcoupl">
              <option value="">保持模板</option>
              <option value="no">no</option>
              <option value="Berendsen">Berendsen</option>
              <option value="C-rescale">C-rescale</option>
              <option value="Parrinello-Rahman">Parrinello-Rahman</option>
            </select>
          </FieldLabel>
          <FieldLabel title="constraints：键长约束类型；all-bonds 可配合更大步长" helpLabel="约束">
            约束 <small>constraints</small>
            <select name="mdp_constraints">
              <option value="">保持模板</option>
              <option value="h-bonds">h-bonds</option>
              <option value="all-bonds">all-bonds</option>
              <option value="none">none</option>
            </select>
          </FieldLabel>
          <FieldLabel title="rcoulomb：库仑相互作用截断半径" helpLabel="rcoulomb nm">
            rcoulomb nm <small>cutoff</small>
            <input name="mdp_rcoulomb" type="number" step="0.1" min="0.1" placeholder="1.0" />
          </FieldLabel>
          <FieldLabel title="rvdw：范德华相互作用截断半径" helpLabel="rvdw nm">
            rvdw nm <small>cutoff</small>
            <input name="mdp_rvdw" type="number" step="0.1" min="0.1" placeholder="1.0" />
          </FieldLabel>
          <FieldLabel title="按 dt 换算 nstenergy / nstlog / nstxout-compressed" helpLabel="输出间隔 ps">
            输出间隔 ps <small>nstenergy/log/xtc</small>
            <input name="mdp_output_interval_ps" type="number" step="1" min="0.001" placeholder="10" />
          </FieldLabel>
        </div>
      </div>
    </div>
  );
}
