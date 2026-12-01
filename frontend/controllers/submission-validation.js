import { validationView } from '../form-state.js';
// Persistent, field-linked validation. Server messages are always plain text.
import { els, scrollToTarget, showWorkspaceView } from "./core.js";

const markedFields = new Map();

function issueField(issue) {
  if (issue.field === "gmx_bin" && issue.ligandIndex == null) return els.gmxBin || null;
  const root = Number.isInteger(issue.ligandIndex)
    ? [...els.jobForm.querySelectorAll(".ligand-card")][issue.ligandIndex]
    : els.jobForm;
  if (!root || !issue.field) return null;
  // Do not interpolate server-provided locations into selectors.
  return [...root.querySelectorAll("input, select, textarea")].find(field =>
    Number.isInteger(issue.ligandIndex) ? field.dataset.ligandField === issue.field : field.name === issue.field,
  ) || (issue.field === "structure_file" && issue.ligandIndex == null ? els.files : null);
}

export function focusSubmissionIssue(issue) {
  const field = issueField(issue);
  if (!field) return;
  showWorkspaceView("compose");
  // Validation may also need to expose a stale reference in the other ligand input mode.
  field.closest(".ligand-prepared-only, .ligand-acpype-only")?.classList.add("submission-field-revealed");
  focusComposeField(field);
}

export function focusComposeField(field) {
  els.jobForm.dispatchEvent(new CustomEvent("compose-reveal-field", { detail: field }));
  for (let parent = field.parentElement; parent && parent !== els.jobForm; parent = parent.parentElement) {
    if (parent.tagName === "DETAILS") parent.open = true;
    if (parent.id === "mdp-panel-body" && parent.hidden) document.querySelector("#mdp-panel-toggle")?.click();
  }
  // Some guided-mode fields depend on parameter overrides. Reveal them in
  // expert view without changing simulation options or enabling overrides.
  if (!field.getClientRects().length && document.body.dataset.formMode === "guided") {
    document.querySelector("#expert-mode").click();
  }
  scrollToTarget(field, "center");
  field.focus({ preventScroll: true });
}

export function clearSubmissionIssues({ source } = {}) {
  const summary = document.querySelector("#submission-errors");
  if (source && summary?.dataset.source !== source) return;
  for (const [field, previous] of markedFields) {
    if (previous.invalid == null) field.removeAttribute("aria-invalid");
    else field.setAttribute("aria-invalid", previous.invalid);
    if (previous.describedBy == null) field.removeAttribute("aria-describedby");
    else field.setAttribute("aria-describedby", previous.describedBy);
    field.classList.remove("input-error");
  }
  markedFields.clear();
  document.querySelectorAll(".submission-field-revealed").forEach(field => {
    // Keep a revealed input available while the user is correcting it.
    if (!field.contains(document.activeElement)) field.classList.remove("submission-field-revealed");
  });
  if (summary) { summary.hidden = true; validationView.set(null); }
}

export function showSubmissionIssues(issues, { focus = true, source = "submit" } = {}) {
  if (!issues.length) { clearSubmissionIssues(); return; }
  const summary = document.querySelector('#submission-errors');
  // Focusing can commit an input's native change event. Let that clear the old
  // feedback before installing the new issues, not after rendering them.
  if (focus) {
    showWorkspaceView("compose");
    summary.hidden = false;
    summary.focus();
  }
  clearSubmissionIssues();
  summary.hidden = false;
  summary.dataset.source = source;
  validationView.set(issues.map((issue, index) => {
    const field = issueField(issue);
    if (field) {
      if (!markedFields.has(field)) markedFields.set(field, {
        invalid: field.getAttribute("aria-invalid"), describedBy: field.getAttribute("aria-describedby"),
      });
      field.setAttribute("aria-invalid", "true");
      field.classList.add("input-error");
      field.setAttribute("aria-describedby", [field.getAttribute("aria-describedby"), `submission-error-${index}`].filter(Boolean).join(" "));
    }
    return {message: issue.message, focus: field ? () => focusSubmissionIssue(issue) : null};
  }));
}

export function apiSubmissionIssues(error, fallbackMessage) {
  const details = Array.isArray(error.detail) ? error.detail : [];
  if (!details.length) return [{ message: fallbackMessage || error.message || "参数校验失败" }];
  return details.map(item => {
    if (!item || typeof item !== "object") return { message: String(item) };
    const loc = Array.isArray(item.loc) ? item.loc.filter(part => !["body", "query", "path", "params"].includes(part)) : [];
    const ligand = loc.indexOf("ligands");
    const ligandIndex = ligand >= 0 && /^\d+$/.test(String(loc[ligand + 1])) ? Number(loc[ligand + 1]) : undefined;
    const field = String(ligandIndex != null ? loc[ligand + 2] || "" : loc[0] || "");
    const prefix = ligandIndex != null ? `配体 ${ligandIndex + 1} · ${field}：` : field ? `${field}：` : "";
    return { field, ligandIndex, message: prefix + String(item.msg || item.message || "参数校验失败") };
  });
}
