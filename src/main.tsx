import { restore } from "./storage";
import { createRoot } from "react-dom/client";
import { ReactFlowProvider } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "./style.css";
import { Board } from "./Board";
await Promise.allSettled([
  restore(),
  document.fonts.load("650 16px Inter"),
  document.fonts.load("650 23px Caveat"),
]);
createRoot(document.getElementById("root")!).render(
  <ReactFlowProvider>
    <Board />
  </ReactFlowProvider>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => console.warn("Offline cache unavailable"));
