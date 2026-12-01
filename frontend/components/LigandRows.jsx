import FieldLabel from "./FieldLabel.jsx";
import { ligandRows } from "../form-state.js";

function LigandRow({ initial, index, only }) {
  const key = initial.key ?? (index ? `lig${index + 1}` : "lig");
  const name = initial.name ?? "";
  const residue = initial.residue ?? "";
  const count = initial.count ?? 1;
  const mode = initial.mode || "prepared";
  const gro = initial.gro_file ?? "";
  const itp = initial.itp_file ?? "";
  const structure = initial.structure_file ?? "";
  const chemistry = initial.chemistry_file ?? "";
  const smiles = initial.smiles ?? "";
  const charge = initial.charge ?? 0;
  const ph = initial.ph ?? 7.4;
  const protonation = initial.protonation_mode || "preserve";
  const chargeConfirmed = Boolean(initial.charge_confirmed);
  const posres = initial.posres !== false;
  return (
    <div className="ligand-card" data-ligand-index={index} data-mode={mode}>
      <div className="ligand-card-head">
        <strong>配体 {index + 1}</strong>
        <button className="ligand-remove" type="button" data-remove-ligand={index} disabled={only}>
          移除
        </button>
      </div>
      <div className="dense-grid">
        <FieldLabel
          title="配体标识；决定工作文件名（如 ligA_GMX.itp）、index 组名 Ligand_ligA 和 POSRES_LIGA 宏"
          helpLabel="标识"
        >
          标识 <small>key</small>
          <input data-ligand-field="key" defaultValue={key} spellCheck="false" />
        </FieldLabel>
        <FieldLabel
          title="配体分子名，需与 itp 中的 moleculetype 一致（prepared 模式会自动读取 itp 的真实名称）"
          helpLabel="配体名"
        >
          配体名 <small>moleculetype</small>
          <input data-ligand-field="name" defaultValue={name} spellCheck="false" />
        </FieldLabel>
        <FieldLabel title="复合物 PDB 中该配体的残基名；自动拆分时按残基名提取" helpLabel="PDB 残基名">
          PDB 残基名 <small>residue</small>
          <input data-ligand-field="residue" defaultValue={residue} placeholder="如 BTA" spellCheck="false" />
        </FieldLabel>
        <FieldLabel title="topol.top 中写入的该配体分子数" helpLabel="数量">
          数量 <small>count</small>
          <input data-ligand-field="count" type="number" min="1" defaultValue={count} />
        </FieldLabel>
        <FieldLabel
          title="prepared：上传现成的 itp/gro；acpype：由 obabel/acpype 现场参数化"
          helpLabel="模式"
        >
          模式 <small>mode</small>
          <select data-ligand-field="mode" defaultValue={mode}>
            <option value="prepared">prepared itp/gro</option>
            <option value="acpype">obabel/acpype</option>
          </select>
        </FieldLabel>
        <FieldLabel className="check-row" title="NVT/NPT 阶段对该配体施加位置限制" helpLabel="位置限制">
          <input data-ligand-field="posres" type="checkbox" defaultChecked={posres} />
          <span>位置限制</span>
        </FieldLabel>
        <FieldLabel
          className="ligand-prepared-only"
          title="prepared 模式：配体坐标文件"
          helpLabel="配体 .gro"
        >
          配体 .gro <small>coordinates</small>
          <input
            data-ligand-field="gro_file"
            defaultValue={gro}
            placeholder="lig_GMX.gro"
            spellCheck="false"
          />
        </FieldLabel>
        <FieldLabel
          className="ligand-prepared-only"
          title="prepared 模式：配体拓扑文件"
          helpLabel="配体 .itp"
        >
          配体 .itp <small>topology</small>
          <input
            data-ligand-field="itp_file"
            defaultValue={itp}
            placeholder="lig_GMX.itp"
            spellCheck="false"
          />
        </FieldLabel>
        <FieldLabel
          className="ligand-acpype-only"
          title="acpype 模式：配体结构文件（SDF/MOL2；留空则用自动拆分出的 PDB）"
          helpLabel="结构文件"
        >
          结构文件 <small>SDF/MOL2</small>
          <input
            data-ligand-field="structure_file"
            defaultValue={structure}
            placeholder="留空用复合物拆出的 PDB"
            spellCheck="false"
          />
        </FieldLabel>
        <FieldLabel
          className="ligand-acpype-only"
          title="可选：只提供键级、芳香性、形式电荷和质子化状态；配体三维坐标仍取自复合物 PDB"
          helpLabel="化学参考"
        >
          化学参考 <small>SDF/MOL2</small>
          <input
            data-ligand-field="chemistry_file"
            defaultValue={chemistry}
            placeholder="可选"
            spellCheck="false"
          />
        </FieldLabel>
        <FieldLabel
          className="ligand-acpype-only"
          title="与化学文件二选一；SMILES 负责键级、芳香性和形式电荷，共折叠 PDB 负责三维坐标"
          helpLabel="SMILES"
        >
          SMILES <small>chemistry</small>
          <input
            data-ligand-field="smiles"
            defaultValue={smiles}
            placeholder="例如 CC(=O)[O-]"
            spellCheck="false"
            maxlength="2000"
          />
        </FieldLabel>
        <FieldLabel
          className="ligand-acpype-only"
          title="配体净电荷，传给 antechamber -nc"
          helpLabel="净电荷"
        >
          净电荷 <small>charge</small>
          <input data-ligand-field="charge" type="number" defaultValue={charge} />
        </FieldLabel>
        <FieldLabel
          className="ligand-acpype-only"
          title="保留输入状态：按 SDF/SMILES 的形式电荷加氢；按目标 pH：允许 Open Babel 重新估计质子化"
          helpLabel="质子化"
        >
          质子化 <small>protonation</small>
          <select data-ligand-field="protonation_mode" defaultValue={protonation}>
            <option value="preserve">保留 SDF/SMILES 状态</option>
            <option value="ph">按目标 pH 估计</option>
          </select>
        </FieldLabel>
        <FieldLabel
          className="ligand-acpype-only"
          title="Open Babel -p 使用的目标 pH；仍需人工确认质子化与互变异构体"
          helpLabel="目标 pH"
        >
          目标 pH <small>protonation</small>
          <input data-ligand-field="ph" type="number" min="0" max="14" step="0.1" defaultValue={ph} />
        </FieldLabel>
        <FieldLabel
          className="ligand-acpype-only check-row"
          title="ACPYPE/Antechamber 参数化前请先确认配体净电荷；默认 0 不一定正确"
          helpLabel="已确认总电荷"
        >
          <input data-ligand-field="charge_confirmed" type="checkbox" defaultChecked={chargeConfirmed} />
          <span>已确认总电荷</span>
        </FieldLabel>
      </div>
    </div>
  );
}

export default function LigandRows() {
  const rows = ligandRows.useValue();
  return (
    <div id="ligand-list" className="ligand-list">
      {rows.map(({ id, initial }, index) => (
        <LigandRow key={id} initial={initial} index={index} only={rows.length === 1} />
      ))}
    </div>
  );
}
