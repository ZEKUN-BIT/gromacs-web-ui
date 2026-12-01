import FieldLabel from "./FieldLabel.jsx";
export default function AnalysisFields() {
  return (
    <div className="param-section" data-compose-panel="parameters" data-section="analysis">
      <div className="section-heading">
        <div className="section-label">分析项目</div>
        <p>
          轨迹会先修复周期边界并居中；RMSD 和 PCA 在计算时拟合旋转与平移，氢键使用未旋转轨迹。处理后生成
          XVG，默认清理中间轨迹。
        </p>
      </div>
      <div className="dense-grid">
        <FieldLabel title="energy -f：能量文件" helpLabel="EDR 文件">
          EDR 文件 <small>edr</small>
          <input name="edr_file" spellCheck="false" defaultValue="md_0_100.edr" />
        </FieldLabel>
        <FieldLabel title="energy 提取的能量项，如 Potential" helpLabel="能量项">
          能量项 <small>energy term</small>
          <input name="energy_terms" spellCheck="false" defaultValue="Potential" />
        </FieldLabel>
        <FieldLabel title="rms 的拟合与计算组" helpLabel="RMSD 组">
          RMSD 组 <small>rmsd group</small>
          <input name="rmsd_group" spellCheck="false" defaultValue="Backbone" />
        </FieldLabel>
        <FieldLabel title="gyrate 的计算组" helpLabel="Rg 选择">
          Rg 选择 <small>rg selection</small>
          <input name="rg_selection" spellCheck="false" defaultValue="Protein" />
        </FieldLabel>
        <FieldLabel title="hbond：主链氢键分析的第一选择组" helpLabel="氢键主链">
          氢键主链 <small>hbond main</small>
          <input name="hbond_main_a" spellCheck="false" defaultValue="MainChain+H" />
        </FieldLabel>
        <FieldLabel title="hbond：侧链氢键分析的选择组" helpLabel="氢键侧链">
          氢键侧链 <small>hbond side</small>
          <input name="hbond_side_a" spellCheck="false" defaultValue="SideChain" />
        </FieldLabel>
        <FieldLabel title="hbond：蛋白-水氢键分析的第二选择组" helpLabel="氢键水">
          氢键水 <small>hbond water</small>
          <input name="hbond_pw_b" spellCheck="false" defaultValue="Water" />
        </FieldLabel>
        <FieldLabel title="covar / anaeig 使用的原子组" helpLabel="PCA 组">
          PCA 组 <small>pca group</small>
          <input name="pca_group" spellCheck="false" defaultValue="C-alpha" />
        </FieldLabel>
        <FieldLabel className="check-row" title="gmx energy：从 edr 提取能量项" helpLabel="能量 energy">
          <input name="do_energy" type="checkbox" defaultChecked />
          <span>能量 energy</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="gmx rms：计算 RMSD 时间序列" helpLabel="RMSD">
          <input name="do_rmsd" type="checkbox" defaultChecked />
          <span>RMSD</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="回转半径" helpLabel="回转半径 Rg">
          <input name="do_rg" type="checkbox" defaultChecked />
          <span>回转半径 Rg</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="gmx hbond：统计氢键数量" helpLabel="氢键 H-bond">
          <input name="do_hbond" type="checkbox" defaultChecked />
          <span>氢键 H-bond</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="二级结构分析（需 mkdssp）" helpLabel="DSSP">
          <input name="do_dssp" type="checkbox" />
          <span>DSSP</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="主成分分析" helpLabel="PCA">
          <input name="do_pca" type="checkbox" />
          <span>PCA</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="自由能形貌图" helpLabel="SHAM">
          <input name="do_sham" type="checkbox" />
          <span>SHAM</span>
        </FieldLabel>
      </div>
    </div>
  );
}
