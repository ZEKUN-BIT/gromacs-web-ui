import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import "./workbench-theme.css";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import App from "./components/App.jsx";
import { startWorkbench } from "./controllers/main.js";

// Browser-owned file selections, dialogs and canvas contexts live for the
// lifetime of the workbench. Mount once, before starting network subscriptions.
const root = createRoot(document.getElementById("app"));
flushSync(() => root.render(<App />));
startWorkbench();
