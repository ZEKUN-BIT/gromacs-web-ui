import { flushSync } from "react-dom";
import { viewState } from "./view-state.js";

// Selects stay uncontrolled so native form reset, keyboard and FormData work.
// Commit new choices before a workflow restores the selected value.
const groups = new Map();
export function choiceList(name) {
  if (!groups.has(name)) groups.set(name, viewState(null));
  return groups.get(name);
}
export function setChoices(name, rows) {
  flushSync(() => choiceList(name).set(rows));
}
