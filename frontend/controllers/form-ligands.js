import { flushSync } from "react-dom";
import { ligandRows } from "../form-state.js";
// 多配体编辑与 PDB 配体识别。

import { els, toast } from "./core.js";
import { selectedUploadFiles } from "./form-files.js";

const PDB_WATER_RESIDUES = new Set(["HOH", "WAT", "SOL", "H2O", "TIP3", "TIP3P", "TIP4P", "OPC", "OPC3"]);
const PDB_ION_RESIDUES = new Set([
  "AG", "AL", "BA", "BR", "CA", "CAL", "CD", "CL", "CLA", "CO", "CS", "CU",
  "F", "FE", "FE2", "FE3", "HG", "IOD", "K", "LI", "MG", "MG2", "MN", "NA",
  "NI", "PB", "POT", "RB", "SOD", "SR", "ZN",
]);

export function ligandCards() {
  return Array.from(els.jobForm.querySelectorAll(".ligand-card"));
}

function suggestedLigandKey(index) {
  return index === 0 ? "lig" : `lig${index + 1}`;
}

let nextRow = 0;
export function clearLigandRows() { flushSync(() => ligandRows.set([])); }

export function refreshRowMode(card) {
  const mode = card.querySelector("[data-ligand-field='mode']")?.value || "prepared";
  card.dataset.mode = mode;
}

export function addLigandRow(initial = {}) {
  const rows = ligandRows.get();
  const index = rows.length;
  flushSync(() => ligandRows.set([...rows, { id: ++nextRow, initial: { ...initial, key: initial.key ?? suggestedLigandKey(index) } }]));
  return index;
}

export function ensureDefaultLigandRow() {
  if (!ligandCards().length) addLigandRow();
}

export function removeLigandRow(index) {
  const cards = ligandCards();
  const card = cards.find((item) => Number(item.dataset.ligandIndex) === index);
  if (!card) return;
  if (cards.length <= 1) {
    toast("至少保留一个配体", "info");
    return;
  }
  flushSync(() => ligandRows.set(ligandRows.get().filter((_, i) => i !== index)));
  return true;
}

export function readLigandPayload() {
  const rows = new Map();
  els.jobForm.querySelectorAll("[data-ligand-field]").forEach((field) => {
    const card = field.closest(".ligand-card");
    if (!card) return;
    const index = Number(card.dataset.ligandIndex);
    if (Number.isNaN(index)) return;
    if (!rows.has(index)) rows.set(index, {});
    const entry = rows.get(index);
    let value;
    if (field.type === "checkbox") value = field.checked;
    else if (field.type === "number") value = field.value === "" ? "" : Number(field.value);
    else value = field.value;
    entry[field.dataset.ligandField] = value;
  });
  return [...rows.entries()].sort(([left], [right]) => left - right).map(([, entry]) => entry);
}

export function setLigandCardField(card, fieldName, value, selectedNames, changed) {
  if (!value) return;
  const field = card.querySelector(`[data-ligand-field='${fieldName}']`);
  if (!field) return;
  const current = String(field.value || "").trim();
  const shouldReplace = !current || field.dataset.autoUpload === "true" || !selectedNames.has(current);
  if (!shouldReplace || current === value) return;
  field.value = value;
  field.dataset.autoUpload = "true";
  field.classList.add("auto-filled");
  window.setTimeout(() => field.classList.remove("auto-filled"), 900);
  changed.push(`配体 ${Number(card.dataset.ligandIndex) + 1} ${fieldName}: ${value}`);
}

export async function detectLigandsFromPdb() {
  const protein = String(els.jobForm.querySelector("[name='protein_file']")?.value || "").trim();
  const file = selectedUploadFiles().find((item) => item.name === protein && item.name.toLowerCase().endsWith(".pdb"));
  if (!file) {
    toast("先在右侧上传复合物 PDB，并让「蛋白文件」指向它", "error");
    return;
  }
  let text;
  try {
    text = await file.text();
  } catch {
    toast("无法读取 PDB 文件内容", "error");
    return;
  }
  if (String(els.jobForm.querySelector("[name='protein_file']")?.value || "").trim() !== protein
      || !selectedUploadFiles().includes(file)) {
    toast("蛋白文件已变化，请重新识别当前 PDB 的配体。", "info");
    return;
  }
  const residues = [];
  const seen = new Set();
  for (const line of text.split("\n").slice(0, 200000)) {
    const record = line.slice(0, 6).trim().toUpperCase();
    if (record !== "HETATM") continue;
    const residue = line.slice(17, 20).trim().toUpperCase();
    if (!residue || seen.has(residue)) continue;
    if (PDB_WATER_RESIDUES.has(residue) || PDB_ION_RESIDUES.has(residue)) continue;
    seen.add(residue);
    residues.push(residue);
  }
  if (!residues.length) {
    toast("PDB 里没有找到非水/非离子的 HETATM 残基", "info");
    return;
  }
  const cards = ligandCards();
  residues.forEach((residue, position) => {
    if (position < cards.length) {
      const field = cards[position].querySelector("[data-ligand-field='residue']");
      if (field && !String(field.value || "").trim()) field.value = residue;
    } else {
      addLigandRow({ key: suggestedLigandKey(position), residue, mode: "acpype" });
    }
  });
  toast(`识别到 ${residues.length} 个 HETATM 残基：${residues.join(", ")}；已填入配体行`, "success");
  return true;
}
