import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import AgentMessage from '../../frontend/components/AgentMessage.jsx';
import PlotResults from '../../frontend/components/PlotResults.jsx';
import { plotResults } from '../../frontend/result-state.js';
export { els, state, updateText, escapeHtml } from '../../frontend/controllers/core.js';
export * from '../../frontend/controllers/plots.js';

let root;
export function renderMessage(message) {
  root ??= createRoot(document.querySelector('#messages'));
  flushSync(() => root.render(<AgentMessage message={message} />));
}
export function mountPlots() {
  root = createRoot(document.querySelector('#plot-panel'));
  flushSync(() => root.render(<PlotResults />));
}
export function clearPlots() { flushSync(() => plotResults.set(null)); }
