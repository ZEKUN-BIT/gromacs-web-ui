import { useState } from "react";
import { commandView, mdpView, protocolView, environmentRows } from "../form-state.js";
import { toast } from "../controllers/core.js";

function Command({ step }) {
  const [copied, setCopied] = useState(false);
  const command = step.args.join(" ");
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
      toast("命令已复制", "success");
    } catch {
      toast("复制失败，请检查浏览器权限", "error");
    }
  }
  return (
    <li>
      <div className="command-preview-head">
        <strong>
          {step.title}
          {step.kind === "internal" && " · 内部处理"}
          {step.stdin && " · stdin"}
        </strong>
        <button className="copy-command" type="button" title="复制这一步命令" onClick={copy}>
          {copied ? "已复制" : "复制"}
        </button>
      </div>
      <code>{command}</code>
      {step.stdin_text && <pre className="stdin-preview">{step.stdin_text}</pre>}
    </li>
  );
}
export function CommandPreview() {
  const { steps, title, error } = commandView.useValue(),
    mdp = mdpView.useValue();
  return (
    <>
      <div id="mdp-preview" className="mdp-preview" hidden={!mdp.length}>
        {mdp.length > 0 && (
          <>
            <strong>本次会覆盖 {mdp.length} 个 MDP 参数</strong>
            <div className="mdp-preview-list">
              {mdp.map((item, i) => (
                <div className="mdp-preview-row" key={i}>
                  <span>{item.file}</span>
                  <code>
                    {item.key} = {item.value} · {item.label}
                  </code>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <ol id="command-preview" className="command-preview">
        {title ? (
          <li className="preview-blocked">
            <strong>{title}</strong>
            <code>{error}</code>
          </li>
        ) : (
          steps.map((step, i) => <Command key={`${i}:${step.title}`} step={step} />)
        )}
      </ol>
    </>
  );
}
const names = { NPT: "限制 NPT", "NPT unrestrained": "无限制 NPT", Production: "生产 MD" };
export function ProtocolPreview() {
  const model = protocolView.useValue();
  return (
    <div id="protocol-summary" className="protocol-summary" aria-live="polite">
      {model?.error ||
        (model && (
          <>
            <strong>本次协议 · 总生产采样 {model.total}</strong>
            <div className="report-table-scroll">
              <table>
                <thead>
                  <tr>
                    {["阶段与来源", "每段时长", "温度", "压控"].map((name) => (
                      <th key={name}>{name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {model.stages.map((stage) => (
                    <tr key={stage.stage}>
                      <th scope="row">
                        {names[stage.stage] || stage.stage}
                        {stage.replicas > 1 && ` × ${stage.replicas}`}
                        <small title={stage.source}>
                          {stage.source === "uploaded"
                            ? "上传文件"
                            : stage.source === "built-in"
                              ? "内置模板"
                              : stage.source.split("/").slice(-3).join("/")}
                          {stage.overrides.length > 0 && " · 已覆盖"}
                        </small>
                      </th>
                      <td>
                        {stage.duration_ns == null
                          ? "未确定"
                          : `${Number(stage.duration_ns.toPrecision(6))} ns`}
                      </td>
                      <td>{stage.temperature_k || "未设置"} K</td>
                      <td>{stage.pcoupl}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
    </div>
  );
}
export function Diagnostics() {
  const rows = environmentRows.useValue();
  return (
    <div id="environment-diagnostics">
      {rows.map(({ label, title, ok, text }) => (
        <div key={label} title={title}>
          <span>{label}</span>
          <strong data-state={ok ? "ok" : "bad"}>{text}</strong>
        </div>
      ))}
    </div>
  );
}
