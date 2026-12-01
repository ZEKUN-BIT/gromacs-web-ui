import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Messages, Actions } from "./Conversation.jsx";
import Options from "./Options.jsx";
import { workspaceView } from "../view-state.js";

export default function AgentPanel() {
  const view = workspaceView.useValue();
  return (
    <section id="agent-panel" className="agent-panel" aria-labelledby="agent-title" hidden={view !== "agent"}>
      <header className="agent-dialog-head">
        <div className="agent-identity">
          <span className="agent-avatar" data-ui-icon="network" aria-hidden="true" />
          <div>
            <Heading level={2} id="agent-title">
              AI 对话
            </Heading>
            <span id="agent-current-model">连接你的模型，安排下一步</span>
          </div>
        </div>
        <div className="agent-head-actions">
          <span id="agent-connection-status" className="agent-connection-status" role="status">
            正在读取配置…
          </span>
          <Button
            id="agent-open-settings"
            label="模型与 API"
            variant="secondary"
            aria-haspopup="dialog"
            aria-controls="agent-settings"
          />
        </div>
      </header>
      <div className="agent-session-tools">
        <label htmlFor="agent-history">
          历史对话
          <select id="agent-history" disabled>
            <Options name="agent-history">
              <option value="">选择已保存的对话…</option>
            </Options>
          </select>
        </label>
        <div className="product-actions">
          <Button id="agent-new-session" label="新对话" variant="secondary" icon={<span className="shell-icon" data-ui-icon="plus" />} />
          <button id="agent-refresh" className="tool-button" data-ui-icon="retry" type="button">
            刷新状态
          </button>
          <button id="agent-delete-session" data-ui-icon="trash" className="tool-button" type="button" disabled>
            清除本次对话
          </button>
        </div>
      </div>
      <div className="agent-thread">
        <div id="agent-scroll" className="agent-scroll" tabIndex="0" aria-label="对话与操作记录">
          <div id="agent-config-notice" className="agent-config-notice" hidden>
            <div>
              <strong>首次使用，连接你的模型</strong>
              <p>API Key 只需保存一次，之后打开页面即可继续对话。</p>
            </div>
            <Button
              label="配置模型"
              variant="primary"
              data-agent-configure=""
              aria-haspopup="dialog"
              aria-controls="agent-settings"
            />
          </div>
          <h3 id="agent-conversation-title" className="agent-conversation-title">
            新对话
          </h3>
          <section id="agent-empty" className="agent-empty" aria-label="开始对话">
            <span className="agent-welcome-mark" data-ui-icon="network" aria-hidden="true" />
            <Heading level={3}>你想分析什么？</Heading>
            <p>描述研究目标，或从下面选择一个任务。</p>
            <div className="agent-starters">
              <button type="button" data-agent-starter="查看当前项目的任务状态，帮我安排下一步。">
                <strong data-ui-icon="layers">梳理任务进度</strong>
                <span>查看运行状态，找到需要处理的任务</span>
              </button>
              <button
                type="button"
                data-agent-starter="帮我准备一个蛋白分子动力学模拟方案，先确认需要的输入和参数。"
              >
                <strong data-ui-icon="flask">准备模拟方案</strong>
                <span>一起确认输入文件、协议和参数</span>
              </button>
              <button type="button" data-agent-starter="查看已完成任务，帮我制定 RMSD 和回转半径分析方案。">
                <strong data-ui-icon="chart">规划结果分析</strong>
                <span>从已有结果制定下一步分析计划</span>
              </button>
            </div>
          </section>
          <div
            id="agent-messages"
            className="agent-messages"
            role="log"
            aria-label="AI 对话记录"
            aria-live="polite"
            aria-relevant="additions text"
          >
            <Messages />
          </div>
          <section id="agent-actions" className="agent-actions" aria-label="待确认操作与执行记录">
            <div id="agent-active-actions" className="agent-action-list">
              <Actions />
            </div>
            <details id="agent-action-history" className="agent-action-history" hidden>
              <summary>
                已处理操作 <span id="agent-action-history-count" />
              </summary>
              <div id="agent-past-actions" className="agent-action-list">
                <Actions past />
              </div>
            </details>
          </section>
          <p id="agent-progress" className="agent-progress" role="status" hidden>
            助手正在处理…
          </p>
          <button id="agent-cancel" className="tool-button" type="button" hidden>
            取消当前操作
          </button>
        </div>
        <button
          id="agent-scroll-latest"
          className="agent-scroll-latest"
          type="button"
          aria-label="回到最新消息"
          hidden
        >
          ↓ 回到最新消息
        </button>
      </div>
      <form id="agent-message-form" className="agent-composer">
        <p id="agent-status" role="status" aria-live="polite" />
        <p id="agent-error" className="product-error" role="alert" hidden />
        <label className="agent-context">
          <input id="agent-include-context" type="checkbox" disabled />
          <span id="agent-context-label">未选择任务；可在任务列表选择后附带摘要。</span>
        </label>
        <div className="agent-compose-box">
          <label htmlFor="agent-message">告诉助手你想完成什么</label>
          <textarea
            id="agent-message"
            rows="2"
            maxLength="8000"
            required
            aria-describedby="agent-input-hint agent-message-count"
            placeholder="描述目标，或继续追问…"
          />
          <div className="agent-send-row">
            <small id="agent-input-hint">Enter 换行 · Ctrl / ⌘ + Enter 发送</small>
            <span id="agent-message-count" className="agent-message-count">
              0 / 8000
            </span>
            <Button id="agent-send" label="发送" variant="primary" type="submit" disabled />
          </div>
        </div>
        <p className="agent-composer-note">任务修改由你逐项确认 · 对话由所选服务商处理</p>
      </form>
    </section>
  );
}
