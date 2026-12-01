import FieldLabel from "./FieldLabel.jsx";
export default function InteractionFields() {
  return (
    <div
      className="param-section interaction-section"
      data-compose-panel="parameters"
      data-section="interaction"
    >
      <div className="section-label">交互输入</div>
      <p className="section-help">
        仅在命令需要选择 GROMACS index 组时覆盖 stdin。留空将使用预览中的默认选择。
      </p>
      <div className="interaction-toolbar">
        <FieldLabel
          className="check-row"
          title="按命令预览中的步骤标题覆盖 stdin；未填写的步骤继续使用自动默认值"
          helpLabel="自定义交互 stdin"
        >
          <input id="custom-stdin" name="custom_stdin" type="checkbox" />
          <span>自定义交互 stdin</span>
        </FieldLabel>
        <button id="fill-stdin-overrides" className="tool-button" type="button">
          从预览生成模板
        </button>
      </div>
      <label className="wide-field">
        stdin 覆盖 <small>用 [步骤标题] 分块；每行会依次发送给 gmx</small>
        <textarea
          id="stdin-overrides"
          name="stdin_overrides"
          rows="7"
          spellCheck="false"
          placeholder="[Create ligand heavy-atom index]
    0 &amp; ! a H*
    q

    [Center trajectory]
    Protein_Lig
    System"
        />
      </label>
    </div>
  );
}
