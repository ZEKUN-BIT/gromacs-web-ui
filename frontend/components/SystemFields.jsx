import Options from "./Options.jsx";
import FieldLabel from "./FieldLabel.jsx";
import { forceFields, waterModels } from "../form-state.js";
export default function SystemFields() {
  return (
    <div className="param-section system-section" data-compose-panel="inputs" data-section="base">
      <fieldset className="base-group">
        <legend data-ui-icon="atom">体系条件</legend>
        <div className="dense-grid system-primary">
          <FieldLabel
            title="优先使用 GROMACS 2026.3 官方自带力场；项目 forcefields/ 仅用于额外安装的自定义力场"
            helpLabel="力场"
          >
            力场 <small id="force-field-source">GROMACS 官方自带</small>
            <input
              name="force_field"
              list="force-field-options"
              spellCheck="false"
              defaultValue="amber19sb"
            />
            <datalist id="force-field-options">
              {forceFields.useValue().map(({ value, label }) => (
                <option key={value} value={value} label={label} />
              ))}
            </datalist>
          </FieldLabel>
          <FieldLabel title="pdb2gmx -water 使用的水模型；可选范围随力场联动" helpLabel="水模型">
            水模型 <small>water</small>
            <select name="water_model">
              {waterModels.useValue().map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </FieldLabel>
        </div>
        <details className="form-disclosure system-disclosure">
          <summary>
            溶剂、盒子与结构处理<span id="system-settings-summary">1 nm 盒壁距离 · 仅中和电荷</span>
          </summary>
          <div className="dense-grid">
            <FieldLabel title="solvate -cs 的溶剂盒子模板；auto 按水模型自动选择" helpLabel="溶剂模板">
              溶剂模板 <small>solvent box</small>
              <select name="solvent_template">
                <Options name="default-solvent_template">
                  <option value="auto">auto</option>
                  <option value="spc216.gro">spc216.gro</option>
                  <option value="tip4p.gro">tip4p.gro</option>
                </Options>
              </select>
            </FieldLabel>
            <FieldLabel
              title="editconf -bt：盒子形状；dodecahedron 在同等距离下溶剂用量更少"
              helpLabel="盒子类型"
            >
              盒子类型 <small>box type</small>
              <select name="box_type">
                <Options name="default-box_type">
                  <option value="dodecahedron">dodecahedron</option>
                  <option value="cubic">cubic</option>
                  <option value="triclinic">triclinic</option>
                  <option value="octahedron">octahedron</option>
                </Options>
              </select>
            </FieldLabel>
            <FieldLabel title="editconf -d：溶质到盒壁的最小距离" helpLabel="盒子距离 nm">
              盒子距离 nm <small>box distance</small>
              <input name="box_distance" type="number" step="0.1" min="0.1" defaultValue="1.0" />
            </FieldLabel>
            <FieldLabel
              title="genion -conc：目标盐浓度；留空则只中和电荷、不额外加盐"
              helpLabel="盐浓度 mol/L"
            >
              盐浓度 mol/L <small>ion conc.</small>
              <input
                name="ion_concentration"
                type="number"
                min="0"
                max="5"
                step="0.01"
                placeholder="留空仅中和；如 0.15"
              />
            </FieldLabel>
            <FieldLabel title="genion 的溶剂选择组：把其中的水分子替换为离子" helpLabel="溶剂组名">
              溶剂组名 <small>solvent group</small>
              <input name="solvent_group" spellCheck="false" defaultValue="SOL" />
            </FieldLabel>
          </div>
          <div className="dense-grid execution-options">
            <FieldLabel
              className="check-row"
              title="pdb2gmx -ignh：忽略输入结构中的氢原子命名"
              helpLabel="忽略氢原子名"
            >
              <input name="ignh" type="checkbox" />
              <span>忽略氢原子名</span>
            </FieldLabel>
            <FieldLabel
              className="check-row"
              title="会移除结晶水、常见离子和蛋白流程中的全部 HETATM；可能丢失辅因子，确认后再启用"
              helpLabel="清理水/离子/HETATM（谨慎）"
            >
              <input name="clean_pdb" type="checkbox" />
              <span>清理水/离子/HETATM（谨慎）</span>
            </FieldLabel>
          </div>
        </details>
      </fieldset>
    </div>
  );
}
