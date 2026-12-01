// 入口模块：事件绑定、轮询、启动。

import { bindLogViewer } from "./log-viewer.js";
import {
  FILE_FIELD_NAMES,
  els,
  state,
  cacheElements,
  updateText,
  toast,
  closeConfirmDialog,
  showWorkspaceView,
} from "./core.js";
import {
  saveSettings,
  setMdpPanelExpanded,
  updateMdpPanelState,
  fillStdinOverridesFromPreview,
  syncFileFieldsFromUploads,
  selectedFileSummary,
  renderWorkflowGuide,
  renderForceFieldSource,
  renderWaterModelOptions,
  refreshHealth,
  refreshPreview,
  debouncedPreview,
  toggleSections,
  ensureDefaultLigandRow,
  addLigandRow,
  removeLigandRow,
  detectLigandsFromPdb,
  refreshRowMode,
  applyHardwareRecommendation,
  updateResourceAdvice,
} from "./form.js";
import {
  submitJob,
  bindSubmissionRecovery,
  selectJob,
  renderJobs,
  refreshJobs,
  applyFileFilter,
  renderActiveJob,
  forgetDeletedJob,
} from "./jobs.js";
import {
  cancelActiveJob,
  adoptActiveJob,
  resumeActiveJob,
  retryActiveJob,
  skipActiveJob,
  cloneActiveJob,
  benchmarkActiveJob,
  bindJobComparison,
} from "./job-actions.js";
import { bindDraftSaving, restoreDraft } from "./drafts.js";
import { bindPlotControls } from "./plots.js";
import { bindExistingAnalysis } from "./existing-analysis.js";
import { bindResearch } from "./research.js";
import { bindStorage } from "./storage.js";
import { bindAgent } from "./agent.js";
import { prepareWorkspace, bindWorkspace, refreshComposerSummary } from "./workspace.js";
import { bindResultSummary } from "./result-summary.js";
import { bindTrajectory } from "./trajectory.js";
import { bindStructureViewers } from "./structure-viewer.js";

import { connectEventStream, disconnectEventStream, bindConnectionStatus, syncWorkspaceStream } from "./event-stream.js";
import { bindNavigation } from "./navigation.js";

/* ---------- 事件绑定 ---------- */

function bindUI() {
  bindSubmissionRecovery();
  bindLogViewer();
  bindConnectionStatus();
  bindStorage();
  bindAgent();
  document.addEventListener("storage-cleaned", async (event) => {
    for (const jobId of event.detail.deleted_jobs) forgetDeletedJob(jobId);
    state.artifactKey = "";
    state.filesSignature = "";
    await refreshJobs().catch((error) => toast(error.message, "error"));
    await renderActiveJob().catch((error) => toast(error.message, "error"));
    connectEventStream();
  });
  bindExistingAnalysis();
  bindResearch();
  els.saveSettings.addEventListener("click", saveSettings);
  for (const field of [els.gmxBin, els.maxParallel, document.querySelector("#analysis-parallel")]) {
    field?.addEventListener("input", () => { field.dataset.userEdited = "true"; });
  }
  els.applyHardwareRecommendation?.addEventListener("click", applyHardwareRecommendation);
  els.maxParallel?.addEventListener("input", updateResourceAdvice);
  els.submitJob.addEventListener("click", submitJob);
  els.cancelJob.addEventListener("click", cancelActiveJob);
  els.adoptJob.addEventListener("click", adoptActiveJob);
  els.resumeJob.addEventListener("click", resumeActiveJob);
  els.retryJob.addEventListener("click", retryActiveJob);
  els.skipJob.addEventListener("click", skipActiveJob);
  els.cloneJob?.addEventListener("click", cloneActiveJob);
  els.benchmarkJob?.addEventListener("click", benchmarkActiveJob);
  bindJobComparison();
  els.mdpPanelToggle?.addEventListener("click", () => {
    setMdpPanelExpanded(els.mdpPanelToggle.getAttribute("aria-expanded") !== "true");
  });
  els.addLigand?.addEventListener("click", () => {
    addLigandRow();
    renderWorkflowGuide();
    debouncedPreview();
  });
  els.detectLigands?.addEventListener("click", detectLigandsFromPdb);
  els.ligandList?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-ligand]");
    if (!button) return;
    removeLigandRow(Number(button.dataset.removeLigand));
    renderWorkflowGuide();
  });
  els.fillStdinOverrides?.addEventListener("click", fillStdinOverridesFromPreview);
  els.submitWarningCancel?.addEventListener("click", () => closeConfirmDialog(false));
  els.submitWarningConfirm?.addEventListener("click", () => closeConfirmDialog(true));
  els.submitWarning?.addEventListener("click", (event) => {
    if (event.target === els.submitWarning) closeConfirmDialog(false);
  });
  els.submitWarning?.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeConfirmDialog(false);
  });
  els.submitWarning?.addEventListener("close", () => {
    if (!els.submitWarning.open) closeConfirmDialog(false);
  });
  els.submitWarning?.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const controls = Array.from(els.submitWarning.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter((control) => control.getClientRects().length > 0);
    const first = controls[0], last = controls.at(-1);
    if (!first) { event.preventDefault(); return; }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      els.jobFilter.focus();
      els.jobFilter.select();
    }
  });

  els.copyJobDirectory?.addEventListener("click", async () => {
    const path = els.jobDirectory.textContent || "";
    if (!path || path === "-") return;
    try {
      await navigator.clipboard.writeText(path);
      toast("结果目录已复制", "success");
    } catch {
      toast("复制失败，请检查浏览器权限", "error");
    }
  });

  els.files.addEventListener("change", () => {
    syncFileFieldsFromUploads({ notify: true });
    updateText(els.fileSummary, selectedFileSummary());
    renderWorkflowGuide();
    refreshPreview();
  });

  let jobSearchTimer = null;
  els.jobFilter?.addEventListener("input", () => {
    state.jobFilter = els.jobFilter.value;
    state.jobsOffset = 0;
    state.jobs = [];
    state.jobsSnapshot = "";
    state.jobsBusy = true;
    state.jobsSignature = "";
    renderJobs();
    disconnectEventStream();
    window.clearTimeout(jobSearchTimer);
    jobSearchTimer = window.setTimeout(() => {
      refreshJobs().catch((error) => toast(error.message, "error")).finally(connectEventStream);
    }, 250);
  });
  els.fileFilter.addEventListener("input", applyFileFilter);
  function clearFileFilter() {
    els.fileFilter.value = "";
    els.fileFilter.focus();
    applyFileFilter();
  }
  els.clearFileFilter.addEventListener("click", clearFileFilter);
  els.outputFiles.addEventListener("click", (event) => {
    if (event.target.closest("[data-clear-file-filter]")) clearFileFilter();
  });

  // 输入时防抖刷新预览，避免每次击键都发请求
  els.jobForm.addEventListener("input", (event) => {
    if (event.target?.name) event.target.dataset.userEdited = "true";
    if (event.target?.name?.startsWith("mdp_") && event.target.name !== "mdp_override_enabled") {
      els.jobForm.querySelector("[name='mdp_override_enabled']").checked = true;
    }
    if (event.target?.name && FILE_FIELD_NAMES.has(event.target.name)) {
      delete event.target.dataset.autoUpload;
    }
    if (event.target?.dataset?.ligandField) {
      delete event.target.dataset.autoUpload;
    }
    if (["ntmpi", "ntomp", "pin", "gpu"].includes(event.target?.name)) {
      event.target.dataset.userEdited = "true";
    }
    updateResourceAdvice();
    if (event.target?.name === "force_field") {
      event.target.dataset.userEdited = "true";
      renderForceFieldSource();
    }
    renderWaterModelOptions();
    updateMdpPanelState();
    renderWorkflowGuide();
    debouncedPreview();
  });
  els.jobForm.addEventListener("change", (event) => {
    if (event.target?.name) event.target.dataset.userEdited = "true";
    toggleSections();
    syncFileFieldsFromUploads();
    renderWaterModelOptions();
    updateMdpPanelState();
    renderWorkflowGuide();
    refreshPreview();
  });
  els.jobForm.addEventListener("change", (event) => {
    if (event.target?.dataset?.ligandField === "mode") {
      refreshRowMode(event.target.closest(".ligand-card"));
    }
  });

  // 拖放：真正把文件赋给 input
  ["dragenter", "dragover"].forEach((eventName) => {
    els.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      els.dropzone.classList.add("dragging");
    });
  });
  els.dropzone.addEventListener("dragleave", (event) => {
    if (!els.dropzone.contains(event.relatedTarget)) {
      els.dropzone.classList.remove("dragging");
    }
  });
  els.dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    els.dropzone.classList.remove("dragging");
    const dropped = event.dataTransfer?.files;
    if (!dropped?.length) return;
    try {
      els.files.files = dropped;
      els.files.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {
      toast("无法读取拖入的文件，请改用点击选择", "error");
    }
  });

  // 页面回到前台时立即刷新一次
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      disconnectEventStream();
    } else {
      refreshJobs().catch((error) => toast(error.message, "error")).finally(connectEventStream);
    }
  });
  window.addEventListener("jobs-page-change", connectEventStream);
}

export function startWorkbench() {
  cacheElements();
  showWorkspaceView("compose", false);
  const workspaceReady = prepareWorkspace();
  bindUI();
  bindWorkspace();
  bindResultSummary();
  bindStructureViewers();
  bindTrajectory();
  const navigationReady = bindNavigation();
  for (const event of ["workspace-view-change", "active-job-change"]) {
    window.addEventListener(event, () => queueMicrotask(syncWorkspaceStream));
  }
  window.addEventListener("open-source-job", event => selectJob(event.detail));
  bindPlotControls(renderActiveJob);
  ensureDefaultLigandRow();
  restoreDraft();
  bindDraftSaving();
  toggleSections();
  setMdpPanelExpanded(false);
  updateMdpPanelState();
  renderWorkflowGuide();
  refreshComposerSummary();
  void refreshJobs().catch((error) => toast(error.message, "error")).finally(() => {
    if (state.jobsTotal > 0) document.querySelector("#start-guide").open = false;
    connectEventStream();
    navigationReady();
  });
  void refreshPreview();
  // Revisit a selected task once capability discovery completes, even if an
  // idle task has no further SSE updates to trigger its result summary.
  void workspaceReady.then(() => renderActiveJob());
  // Diagnostics and product defaults load independently of history and SSE.
  void Promise.allSettled([workspaceReady, refreshHealth().catch((error) => toast(error.message, "error"))]).then(() => {
    toggleSections();
    renderWorkflowGuide();
    refreshComposerSummary();
    return refreshPreview();
  });
  window.setInterval(() => {
    if (!document.hidden && state.workspaceView === "detail" && ["files", "plots", "quality"].includes(state.detailTab)) {
      void renderActiveJob();
    }
  }, 5000);
}
