import { viewState } from "./view-state.js";

export const guideView = viewState(null);
export const commandView = viewState({ steps: [] });
export const protocolView = viewState(null);
export const mdpView = viewState([]);
export const ligandRows = viewState([]);
export const warningItems = viewState([]);
export const forceFields = viewState([]);
export const waterModels = viewState(["opc", "opc3", "tip3p", "spce", "tip4p"]);
export const environmentRows = viewState([]);
export const validationView = viewState(null);
export const inputMapping = viewState([]);
export const reviewVisible = viewState(false);
export const submissionReview = viewState([]);
export const draftConflict = viewState(null);
export const productAvailability = viewState(null);
