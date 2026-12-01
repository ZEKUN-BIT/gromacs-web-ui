import FieldLabel from "./FieldLabel.jsx";
import { InputMapping } from "./ComposerFeedback.jsx";
export default function InputFields() {
  return (
    <div className="form-column" data-compose-panel="inputs">
      <FieldLabel
        className="job-name-field"
        htmlFor="job-name"
        title="任务的显示名，会用于生成任务目录名；必填"
        helpLabel="任务名 *"
      >
        <span className="field-label">
          任务名{" "}
          <span className="req-mark" aria-hidden="true">
            *
          </span>
        </span>
        <input id="job-name" name="name" required placeholder="例如 protein-md-run" spellCheck="false" />
      </FieldLabel>

      <label className="workflow-intent">
        任务类型
        <select id="workflow-intent">
          <option value="simulation">准备并运行模拟</option>
          <option value="analysis">分析已有轨迹</option>
          <option value="tpr">运行已有 TPR</option>
          <option value="all">全部工作流</option>
        </select>
      </label>
      <fieldset className="workflow-switch">
        <legend>选择工作流</legend>
        <label title="蛋白 + 水溶液全流程：pdb2gmx → 能量最小化 → NPT → 生产 NPT MD">
          <input type="radio" name="workflow" value="protein_md" defaultChecked />
          <span>蛋白 MD</span>
        </label>
        <label title="蛋白-配体复合物全流程，含配体参数化与轨迹后处理">
          <input type="radio" name="workflow" value="protein_ligand_md" />
          <span>复合物 MD</span>
        </label>
        <label title="仅能量最小化：上传结构、拓扑与 minim.mdp">
          <input type="radio" name="workflow" value="em_only" />
          <span>能量最小化</span>
        </label>
        <label title="直接运行已有的 .tpr 文件">
          <input type="radio" name="workflow" value="run_tpr" />
          <span>运行 TPR</span>
        </label>
        <label title="对轨迹计算 RMSD">
          <input type="radio" name="workflow" value="analysis_rmsd" />
          <span>RMSD 分析</span>
        </label>
        <label title="轨迹 PBC 居中、旋转平移拟合、导出第 0 帧">
          <input type="radio" name="workflow" value="postprocess" />
          <span>轨迹后处理</span>
        </label>
        <label title="能量 / RMSD / Rg / 氢键 / DSSP / PCA / SHAM 批量分析">
          <input type="radio" name="workflow" value="analysis_suite" />
          <span>分析套件</span>
        </label>
        <label title="自定义 gmx 子命令（限制在常用子命令范围内）">
          <input type="radio" name="workflow" value="custom" />
          <span>自定义</span>
        </label>
      </fieldset>

      <div className="dropzone" id="dropzone">
        <input id="files" name="files" type="file" multiple aria-labelledby="upload-label" />
        <span className="dropzone-icon" data-ui-icon="upload" aria-hidden="true" />
        <strong id="upload-label">拖入文件，或点击选择</strong>
        <span id="file-summary">可上传结构、拓扑、MDP 和轨迹文件</span>
      </div>

      <div id="input-mapping" className="input-mapping" aria-live="polite">
        <InputMapping />
      </div>
      <details className="new-job-organization">
        <summary>添加项目、标签和备注</summary>
        <label>
          研究项目
          <input name="project" maxLength="80" list="project-options" placeholder="例如 蛋白突变体比较" />
        </label>
        <label>
          标签
          <input name="tags" placeholder="用逗号分隔，例如 WT, 300K" />
        </label>
        <label>
          实验备注
          <textarea name="notes" maxLength="4000" rows="3" placeholder="记录研究目的与实验条件" />
        </label>
      </details>
    </div>
  );
}
