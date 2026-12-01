import WorkbenchHeading from "./WorkbenchHeading.jsx";
import { SavedProfiles } from "./Conversation.jsx";
import Options from "./Options.jsx";
export default function AgentSettings() {
  return (
    <dialog
      id="agent-settings"
      className="product-dialog agent-settings-dialog"
      aria-labelledby="agent-settings-title"
      aria-describedby="agent-disclosure"
    >
      <div className="product-dialog-head">
        <WorkbenchHeading icon="network" id="agent-settings-title" tabIndex="-1">
          模型与 API
        </WorkbenchHeading>
        <button id="agent-settings-close" type="button" aria-label="关闭模型设置">
          关闭
        </button>
      </div>
      <section className="agent-saved-settings" aria-labelledby="agent-saved-title">
        <h3 id="agent-saved-title">已保存的连接</h3>
        <p>查看各服务商的模型、服务地址和密钥状态。密钥保存在本机，刷新页面或重启后自动沿用。</p>
        <div id="agent-saved-profiles" className="agent-saved-profiles">
          <SavedProfiles />
        </div>
      </section>
      <h3 className="agent-settings-heading">编辑连接与模型</h3>
      <form id="agent-config-form" autoComplete="off">
        <fieldset id="agent-config-fields" className="agent-fields" disabled>
          <div className="agent-config-grid">
            <label>
              服务商
              <select id="agent-provider">
                <Options name="agent-provider">
                  <option value="openai">OpenAI（ChatGPT 模型）</option>
                  <option value="deepseek">DeepSeek</option>
                </Options>
              </select>
            </label>
            <label>
              模型
              <select id="agent-model-choice" aria-describedby="agent-model-hint">
                <Options name="agent-model-choice" />
              </select>
            </label>
          </div>
          <label id="agent-custom-model-field" hidden>
            自定义模型 ID
            <input
              id="agent-model"
              required
              maxLength="120"
              spellCheck="false"
              placeholder="服务商支持的模型 ID"
            />
          </label>
          <div className="agent-model-tools">
            <button id="agent-load-models" className="tool-button" type="button">
              获取可用模型
            </button>
            <small id="agent-model-list-status">使用已保存的密钥读取服务商模型列表，不发送对话。</small>
          </div>
          <p id="agent-model-hint">
            切换模型并保存后，下一轮对话使用新模型，无需重新填写 API Key。模型列表不代表已验证工具调用能力。
          </p>
          <label>
            API Key
            <input
              id="agent-api-key"
              type="password"
              autoComplete="new-password"
              spellCheck="false"
              maxLength="4096"
              placeholder="输入新密钥；留空保留已配置密钥"
            />
          </label>
          <p id="agent-key-status" />
          <p id="agent-endpoint" className="agent-endpoint" />
          <div className="product-actions">
            <button id="agent-save" className="primary-action compact" type="submit">
              保存设置
            </button>
            <button id="agent-test" className="tool-button" type="button">
              保存并测试连接
            </button>
            <button id="agent-clear-key" className="tool-button" type="button">
              移除已保存密钥
            </button>
          </div>
          <p>“保存设置”会将此服务商设为当前连接。仅保存不会调用模型；“保存并测试连接”会验证当前设置。</p>
        </fieldset>
      </form>
      <p id="agent-disclosure">
        对话及工具读取的任务摘要会发送给所选服务商，不发送结构或轨迹文件。API 调用由服务商计费。
      </p>
      <p id="agent-settings-status" role="status" aria-live="polite" />
      <p id="agent-settings-error" className="product-error" role="alert" hidden />
    </dialog>
  );
}
