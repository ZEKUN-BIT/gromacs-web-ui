import { metricValues } from "../view-state.js";

export const setJobMetrics = (values = null) => metricValues.set(values);
