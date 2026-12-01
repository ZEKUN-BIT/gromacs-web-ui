import { workspaceView } from "../view-state.js";
import { useAstryx } from "./use-astryx.js";
import { Fragment } from "react";
import AgentMessage from "./AgentMessage.jsx";
import { agentBlocked, conversation, savedProfiles } from "../agent-state.js";
const statusLabel = {
  pending: "等待确认",
  running: "执行中",
  succeeded: "已完成",
  failed: "执行失败",
  cancelled: "已取消",
  rejected: "已拒绝",
  expired: "预览已过期",
  uncertain: "结果待核实",
};
const statusVariants = {
  pending: "warning",
  running: "info",
  succeeded: "success",
  failed: "error",
  uncertain: "warning",
};
export function Messages() {
  const chat = conversation.useValue();
  return chat?.messages.map((message, i) => (
    <AgentMessage key={`${chat.id}:${message.id || i}`} message={message} />
  ));
}
export function Actions({ past }) {
  const chat = conversation.useValue(),
    blocked = agentBlocked.useValue();
  const actions = past ? chat?.past : chat?.active;
  const view = workspaceView.useValue();
  const astryx = useAstryx(view === "agent" && Boolean(actions?.length));
  return actions?.map((action) => {
    const pending = action.status === "pending",
      draft = action.status === "succeeded" && action.result?.kind === "simulation_draft";
    const jobId = action.result?.job_id || action.result?.job?.id;
    return (
      <article key={`${chat.id}:${action.id}`} className="agent-action" data-action-id={action.id}>
        <h3>{action.title || action.tool}</h3>
        <small>
          {astryx ? (
            <astryx.StatusBadge
              label={statusLabel[action.status] || action.status}
              variant={statusVariants[action.status] || "neutral"}
            />
          ) : (
            statusLabel[action.status] || action.status
          )}
        </small>
        <details
          className="agent-action-details"
          open={chat.expanded.get(action.id) ?? pending}
          onToggle={(event) => chat.expanded.set(action.id, event.currentTarget.open)}
        >
          <summary>操作预览</summary>
          <pre>{JSON.stringify(action.preview ?? action.arguments ?? {}, null, 2)}</pre>
        </details>
        {pending && action.expires_at && (
          <small>预览有效期至：{new Date(action.expires_at).toLocaleString()}</small>
        )}
        {action.error && <p className="product-error">{action.error}</p>}
        {action.status === "uncertain" && <p>请先在任务列表核实结果，再决定下一步，避免重复执行。</p>}
        {draft && (
          <p>草案已准备。应用会替换当前表单参数并清空文件选择；请重新选择输入文件、核对参数后提交。</p>
        )}
        <div className="product-actions">
          {pending &&
            [
              ["approve", "确认执行"],
              ["reject", "拒绝"],
            ].map(([decision, label]) => (
              <button
                key={decision}
                type="button"
                className="tool-button"
                data-decision={decision}
                disabled={blocked}
                onClick={() => chat.decide(action.id, decision)}
              >
                {label}
              </button>
            ))}
          {draft && (
            <button
              type="button"
              className="tool-button"
              disabled={blocked}
              onClick={() => chat.applyDraft(action.result.params)}
            >
              应用草案到新任务表单
            </button>
          )}
          {jobId && (
            <button
              type="button"
              className="tool-button"
              disabled={blocked}
              onClick={() => chat.openJob(jobId)}
            >
              查看任务
            </button>
          )}
        </div>
      </article>
    );
  });
}
export function SavedProfiles() {
  const model = savedProfiles.useValue(),
    blocked = agentBlocked.useValue();
  return model?.config.providers.map((spec) => {
    const profile = model.config.profiles[spec.id],
      active = model.config.provider === spec.id;
    const fields = [
      [profile.is_saved || profile.has_api_key ? "已配置模型" : "默认模型", profile.model],
      [
        "API Key",
        { saved: "已保存 · 自动沿用", environment: "来自环境变量" }[profile.key_source] || "尚未配置",
      ],
      ["服务地址", spec.endpoint],
    ];
    return (
      <article
        key={spec.id}
        className="agent-saved-profile"
        data-provider={spec.id}
        data-active={String(active)}
      >
        <div className="agent-profile-heading">
          <h4>{spec.label}</h4>
          {active && <span>当前使用</span>}
        </div>
        <dl>
          {fields.map(([label, value]) => (
            <Fragment key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </Fragment>
          ))}
        </dl>
        <button
          type="button"
          className="tool-button"
          aria-label={`查看或修改 ${spec.label}`}
          disabled={blocked}
          onClick={() => model.edit(spec.id)}
        >
          查看 / 修改
        </button>
      </article>
    );
  });
}
