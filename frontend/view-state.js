import { useSyncExternalStore } from "react";

// Controllers publish immutable snapshots; updating the log or a job does not
// re-render the file inputs, a WebGL viewport, or an unrelated dialog.
export function viewState(initial) {
  let current = initial;
  const subscribers = new Set();
  const subscribe = (notify) => {
    subscribers.add(notify);
    return () => subscribers.delete(notify);
  };
  const get = () => current;
  return {
    get,
    set(value) {
      if (Object.is(value, current)) return;
      current = value;
      subscribers.forEach((notify) => notify());
    },
    useValue() {
      return useSyncExternalStore(subscribe, get);
    },
  };
}

export const workspaceView = viewState("compose");
export const detailTab = viewState("overview");
export const sidebarClosed = viewState(false);
export const taskList = viewState({ rows: [], total: 0, offset: 0, busy: true });
export const metricValues = viewState(null);
