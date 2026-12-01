import FieldLabel from "./FieldLabel.jsx";
import LigandRows from "./LigandRows.jsx";
export default function LigandFields() {
  return (
    <div className="param-section" data-compose-panel="inputs" data-section="ligand">
      <div className="section-heading">
        <div className="section-label">蛋白-配体体系</div>
        <p>
          每个配体一行，分别配置来源、质子化/电荷、拓扑和位置限制。多个配体会自动合并坐标文件、把各配体 itp 的
          [ atomtypes ] 去重合并进 topol.top，并生成独立的 index 组与 POSRES 宏。
        </p>
      </div>
      <div className="dense-grid">
        <FieldLabel title="复合物流程的蛋白结构文件（pdb/gro）" helpLabel="蛋白文件">
          蛋白文件 <small>protein</small>
          <input name="protein_file" placeholder="ak.pdb" spellCheck="false" />
        </FieldLabel>
        <FieldLabel
          className="check-row"
          title="上传复合物 PDB 时自动拆出蛋白和 HETATM 配体"
          helpLabel="自动拆分复合物 PDB"
        >
          <input name="auto_split_complex_pdb" type="checkbox" defaultChecked />
          <span>自动拆分复合物 PDB</span>
        </FieldLabel>
        <FieldLabel title="index 中蛋白组的编号" helpLabel="蛋白组号">
          蛋白组号 <small>protein group</small>
          <input name="protein_group" spellCheck="false" defaultValue="1" />
        </FieldLabel>
        <FieldLabel title="index 中 Protein_Lig 复合物组的编号" helpLabel="复合物组号">
          复合物组号 <small>Protein_Lig</small>
          <input name="protein_lig_group" spellCheck="false" defaultValue="20" />
        </FieldLabel>
        <FieldLabel title="index 中 Water_and_Ions 组的编号" helpLabel="水离子组号">
          水离子组号 <small>Water_Ions</small>
          <input name="water_ions_group" spellCheck="false" defaultValue="21" />
        </FieldLabel>
        <FieldLabel title="genrestr -fc：位置限制力常数（kJ/mol/nm²）" helpLabel="限制力常数">
          限制力常数 <small>restraint fc</small>
          <input name="posres_fc_x" spellCheck="false" defaultValue="1000" />
        </FieldLabel>
        <FieldLabel className="check-row" title="MD 完成后自动执行轨迹后处理" helpLabel="MD 后自动后处理">
          <input name="run_postprocess_after_md" type="checkbox" defaultChecked />
          <span>MD 后自动后处理</span>
        </FieldLabel>
      </div>
      <div className="dense-grid acpype-shared-grid">
        <FieldLabel
          className="check-row"
          title="将配体转为 SDF，并按目标 pH 推断质子化和显式氢；对复合物 PDB 自动拆出的配体建议开启，但必须检查生成结构"
          helpLabel="Open Babel 化学结构准备"
        >
          <input name="use_obabel" type="checkbox" defaultChecked />
          <span>Open Babel 化学结构准备</span>
        </FieldLabel>
        <FieldLabel title="acpype 原子类型方案；gaff2 为推荐" helpLabel="原子类型">
          原子类型 <small>atom type</small>
          <select name="atom_type">
            <option value="gaff2">gaff2</option>
            <option value="gaff">gaff</option>
          </select>
        </FieldLabel>
        <FieldLabel title="antechamber 电荷方法：bcc 常用；user 沿用输入文件电荷" helpLabel="电荷方法">
          电荷方法 <small>charge method</small>
          <select name="charge_method">
            <option value="bcc">bcc</option>
            <option value="gas">gas</option>
            <option value="user">user</option>
          </select>
        </FieldLabel>
      </div>
      <LigandRows />
      <div className="ligand-toolbar">
        <button
          id="detect-ligands"
          className="tool-button"
          type="button"
          title="读取复合物 PDB 里的 HETATM 残基名，并为每个残基建立配体行"
        >
          从复合物 PDB 识别配体
        </button>
        <button id="add-ligand" className="tool-button" type="button" title="再添加一个配体">
          ＋ 添加配体
        </button>
      </div>
      <FieldLabel
        className="wide-field"
        title="逐行发送给 make_ndx 的命令，用于重建分组"
        helpLabel="自定义 index 脚本"
      >
        自定义 index 脚本 <small>index script</small>
        <textarea
          name="index_script"
          rows="4"
          spellCheck="false"
          placeholder="1 | 13
    name 20 Protein_Lig
    ! 20
    name 21 Water_and_Ions
    q"
        />
      </FieldLabel>
    </div>
  );
}
