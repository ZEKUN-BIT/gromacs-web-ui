import { viewState } from "./view-state.js";
export const fileResults = viewState(null);
export const qualityResults = viewState("暂无质量报告");
export const resultSummary = viewState("选择任务后查看。");
export const plotOptions = viewState({});
export const plotResults = viewState(null);
export const logView = viewState({ text: "" });
export const chainLegends = { "compose-structure": viewState([]), "detail-structure": viewState([]) };
export const diffRows = viewState([]);
