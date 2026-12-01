import FieldLabel from "./FieldLabel.jsx";
export default function TrajectoryFields() {
  return (
    <div className="param-section" data-compose-panel="parameters" data-section="post">
      <div className="section-heading">
        <div className="section-label">轨迹输入与处理</div>
        <p>
          这里处理周期性边界、居中和拟合，不会重新运行分子动力学积分。多聚体（如二聚体）请用 cluster
          模式把整条复合物放进同一周期镜像。
        </p>
      </div>
      <div className="dense-grid">
        <FieldLabel title="trjconv -s：运行输入文件" helpLabel="TPR 文件">
          TPR 文件 <small>tpr</small>
          <input name="tpr_file" placeholder="md_0_100.tpr" spellCheck="false" />
        </FieldLabel>
        <FieldLabel title="trjconv -f：轨迹文件" helpLabel="轨迹文件">
          轨迹文件 <small>trajectory</small>
          <input name="trajectory_file" placeholder="md_0_100.xtc" spellCheck="false" />
        </FieldLabel>
        <FieldLabel title="trjconv -n：索引文件" helpLabel="index 文件">
          index 文件 <small>index</small>
          <input name="index_file" placeholder="index.ndx" spellCheck="false" />
        </FieldLabel>
        <FieldLabel title="trjconv -center 的居中参考组" helpLabel="居中组">
          居中组 <small>center group</small>
          <input name="center_group" spellCheck="false" defaultValue="Protein" />
        </FieldLabel>
        <FieldLabel title="trjconv 的输出组" helpLabel="输出组">
          输出组 <small>output group</small>
          <input name="output_group" spellCheck="false" defaultValue="System" />
        </FieldLabel>
        <FieldLabel
          title="trjconv -pbc：周期边界处理方式；cluster 会把选中组整体聚拢到同一镜像，适合二聚体/多聚体"
          helpLabel="PBC 模式"
        >
          PBC 模式 <small>pbc mode</small>
          <select name="pbc_mode" defaultValue="cluster">
            <option value="cluster">cluster（多聚体推荐）</option>
            <option value="mol">mol（整分子）</option>
            <option value="whole">whole（修复断键）</option>
            <option value="nojump">nojump（去跳变）</option>
          </select>
        </FieldLabel>
        <FieldLabel title="trjconv -fit 的拟合参考组" helpLabel="拟合组">
          拟合组 <small>fit group</small>
          <input name="fit_group" spellCheck="false" defaultValue="Backbone" />
        </FieldLabel>
        <FieldLabel title="PBC 居中后的轨迹文件名" helpLabel="居中输出名">
          居中输出名 <small>center output</small>
          <input name="center_output" spellCheck="false" defaultValue="md_0_100_center.xtc" />
        </FieldLabel>
        <FieldLabel title="旋转平移拟合后的轨迹文件名" helpLabel="拟合输出名">
          拟合输出名 <small>fit output</small>
          <input name="fit_output" spellCheck="false" defaultValue="md_0_100_fit.xtc" />
        </FieldLabel>
        <FieldLabel title="轨迹第 0 帧结构输出文件名" helpLabel="首帧输出名">
          首帧输出名 <small>first frame</small>
          <input name="start_pdb" spellCheck="false" defaultValue="start.pdb" />
        </FieldLabel>
        <FieldLabel
          className="check-row"
          title="trjconv -center -pbc（模式见上）；cluster 用于二聚体/多聚体"
          helpLabel="PBC 居中"
        >
          <input name="do_center" type="checkbox" defaultChecked />
          <span>PBC 居中</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="trjconv -fit rot+trans" helpLabel="旋转平移拟合">
          <input name="do_fit" type="checkbox" defaultChecked />
          <span>旋转平移拟合</span>
        </FieldLabel>
        <FieldLabel className="check-row" title="导出轨迹第 0 帧为 PDB" helpLabel="导出第 0 帧">
          <input name="do_dump" type="checkbox" defaultChecked />
          <span>导出第 0 帧</span>
        </FieldLabel>
        <FieldLabel
          className="check-row"
          title="默认在拟合和首帧导出成功后删除体积较大的居中中间轨迹"
          helpLabel="保留居中中间轨迹"
        >
          <input name="keep_centered_trajectory" type="checkbox" />
          <span>保留居中中间轨迹</span>
        </FieldLabel>
        <FieldLabel
          className="check-row"
          title="拟合轨迹与原始轨迹同帧数、体积相近（可达 10 GB 级）；默认在后处理完成后删除，需要用于可视化时勾选保留"
          helpLabel="保留拟合轨迹"
        >
          <input name="keep_fitted_trajectory" type="checkbox" />
          <span>保留拟合轨迹</span>
        </FieldLabel>
      </div>
    </div>
  );
}
