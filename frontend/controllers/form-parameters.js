import { mdpView, protocolView } from "../form-state.js";
// MDP 参数状态、协议摘要与参数覆盖预览。

import { els, updateText, api } from "./core.js";
import { selectedUploadFiles } from "./form-files.js";

export function setMdpPanelExpanded(expanded) {
  if (!els.mdpPanelToggle || !els.mdpPanelBody) return;
  els.mdpPanelBody.hidden = !expanded;
  els.mdpPanelToggle.setAttribute("aria-expanded", String(expanded));
  updateText(els.mdpPanelToggle, expanded ? "收起高级参数" : "高级参数");
}

export function updateMdpPanelState() {
  if (!els.mdpPanelState || !els.jobForm) return;
  const enabled = Boolean(els.jobForm.querySelector("input[name='mdp_override_enabled']")?.checked);
  if (!enabled) {
    updateText(els.mdpPanelState, "使用原始模板");
    return;
  }
  const filled = Array.from(els.jobForm.querySelectorAll("[name^='mdp_']"))
    .filter((field) => field.name !== "mdp_override_enabled" && String(field.value || "").trim())
    .length;
  updateText(els.mdpPanelState, filled ? `已启用覆盖，${filled} 项已填写` : "已启用覆盖，等待填写参数");
}

export async function refreshProtocolPreview(params, signal, { files = selectedUploadFiles(), isCurrent = () => true } = {}) {
  if (!["protein_md", "protein_ligand_md"].includes(params.workflow)) {
    protocolView.set(null);
    return;
  }
  try {
    const uploaded_mdp = {};
    for (const file of files) {
      if (!["ions.mdp", "minim.mdp", "nvt.mdp", "npt.mdp", "md.mdp"].includes(file.name)) continue;
      if (file.size > 262144) throw new Error("MDP 超过 256 KiB，无法预览协议");
      uploaded_mdp[file.name] = await file.text();
    }
    if (signal.aborted || !isCurrent()) return;
    const result = await api("/api/protocol-preview", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...params, uploaded_mdp }), signal, timeoutMs: 30_000,
    });
    if (signal.aborted || !isCurrent()) return;
    const production = result.stages.find((stage) => stage.stage === "Production");
    const npt = result.stages.find((stage) => stage.stage === "NPT");
    const nvt = result.stages.find((stage) => stage.stage === "NVT");
    const placeholders = { mdp_dt_ps: production?.dt_ps, mdp_md_ns: production?.duration_ns,
      mdp_npt_ns: npt?.duration_ns, mdp_nvt_ns: nvt?.duration_ns,
      mdp_temperature_k: production?.temperature_k?.split(/\s+/)[0], mdp_pressure_bar: production?.pressure_bar };
    Object.entries(placeholders).forEach(([name, value]) => {
      const input = els.jobForm.querySelector(`[name='${name}']`);
      if (input && value != null) input.placeholder = String(value);
    });
    const total = production?.duration_ns != null ? `${Number((production.duration_ns * production.replicas).toPrecision(6))} ns` : "未确定";
    protocolView.set({ total, stages: result.stages });
  } catch (error) {
    if (!signal.aborted && isCurrent()) protocolView.set({ error: error.message });
    throw error;
  }
}

export function renderMdpPreview(overrides = []) {
  mdpView.set(overrides);
}
