import WorkbenchHeading from "./WorkbenchHeading.jsx";
import Options from "./Options.jsx";
export default function AnalysisDialog() {
  return (
    <dialog
      id="existing-analysis-dialog"
      className="existing-analysis-dialog"
      aria-labelledby="existing-analysis-title"
    >
      <form id="existing-analysis-form">
        <WorkbenchHeading icon="chart" level={3} id="existing-analysis-title">继续分析</WorkbenchHeading>
        <p id="existing-analysis-source" className="analysis-source-name" />
        <fieldset id="existing-analysis-fields">
          <label>
            分析任务名称
            <input name="name" maxLength="160" required />
          </label>
          <div className="analysis-input-grid">
            <label>
              轨迹 XTC / TRR
              <select name="trajectory_file" required>
                <Options name="analysis-trajectory_file" />
              </select>
            </label>
            <label>
              拓扑 TPR
              <select name="tpr_file" required>
                <Options name="analysis-tpr_file" />
              </select>
            </label>
            <label>
              索引 NDX
              <select name="index_file">
                <Options name="analysis-index_file" />
              </select>
            </label>
            <label>
              能量 EDR
              <select name="edr_file">
                <Options name="analysis-edr_file" />
              </select>
            </label>
            <label>
              开始时间 ns
              <input name="begin_ns" type="number" min="0" step="any" required defaultValue="0" />
            </label>
            <label>
              结束时间 ns
              <input name="end_ns" type="number" min="0" step="any" placeholder="轨迹末尾" />
            </label>
          </div>
          <p id="existing-analysis-size" className="analysis-storage" />
          <fieldset className="analysis-metrics">
            <legend>分析指标</legend>
            <label>
              <input type="checkbox" name="do_rmsd" defaultChecked />
              RMSD
            </label>
            <label>
              <input type="checkbox" name="do_rg" defaultChecked />
              回转半径 Rg
            </label>
            <label>
              <input type="checkbox" name="do_energy" />
              能量
            </label>
            <label>
              <input type="checkbox" name="do_hbond" />
              氢键
            </label>
            <label>
              <input type="checkbox" name="do_dssp" />
              二级结构 DSSP
            </label>
            <label>
              <input type="checkbox" name="do_pca" />
              主成分 PCA
            </label>
          </fieldset>
          <label className="analysis-dry-run">
            <input type="checkbox" name="do_research" />
            研究分析：构象、残基波动与配体接触
          </label>
          <div id="research-settings" className="analysis-input-grid" hidden>
            <label>
              配体索引组
              <select name="research_ligand_group">
                <Options name="analysis-research_ligand_group">
                  <option value="">仅分析蛋白</option>
                </Options>
              </select>
            </label>
            <label>
              每 N 帧取一帧
              <input name="research_stride" type="number" min="1" max="10000" required defaultValue="10" />
            </label>
            <label>
              重原子接触阈值 nm
              <input
                name="contact_cutoff_nm"
                type="number"
                min="0.2"
                max="1"
                step="0.01"
                required
                defaultValue="0.45"
              />
            </label>
          </div>
          <button id="analysis-preflight" className="tool-button" type="button">
            检查轨迹规模与空间
          </button>
          <p id="analysis-preflight-result" className="analysis-storage" role="status" hidden />
          <details className="analysis-selections">
            <summary>原子组与能量项</summary>
            <div className="analysis-input-grid">
              <label>
                PBC 聚集组
                <input name="center_group" required maxLength="256" defaultValue="Protein" />
              </label>
              <label>
                RMSD 拟合组
                <input name="fit_group" required maxLength="256" defaultValue="Backbone" />
              </label>
              <label>
                RMSD 测量组
                <input name="rmsd_group" required maxLength="256" defaultValue="Backbone" />
              </label>
              <label>
                Rg 选择
                <input name="rg_selection" required maxLength="256" defaultValue="Protein" />
              </label>
              <label>
                能量项
                <input name="energy_terms" required maxLength="256" defaultValue="Potential" />
              </label>
            </div>
          </details>
          <label className="analysis-dry-run">
            <input name="dry_run" type="checkbox" />
            仅生成命令（Dry run）
          </label>
        </fieldset>
        <p id="existing-analysis-error" className="job-alert" role="alert" hidden />
        <p id="existing-analysis-status" role="status" hidden />
        <div className="dialog-actions">
          <button id="existing-analysis-cancel" className="tool-button" type="button">
            取消
          </button>
          <button id="existing-analysis-submit" className="primary-action compact" type="submit">
            创建分析任务
          </button>
        </div>
      </form>
    </dialog>
  );
}
