import { viewState } from "./view-state.js";
export const storageRows = viewState(null);
export const storagePreview = viewState(null);
export const storageUsage = viewState(null);
export function size(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  const power = Math.min(4, Math.floor(Math.log(value) / Math.log(1024)));
  return `${(value / 1024 ** power).toFixed(1)} ${["B", "KiB", "MiB", "GiB", "TiB"][power]}`;
}
