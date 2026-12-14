import { Reader } from "./Publish";
import { Dashboard } from "./Dashboard";
import { useSyncExternalStore } from "react";
import { useBoard } from "./store";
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
function subscribe(fn: () => void) {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}
function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const key = useBoard((s) => s.p.id + ":" + s.p.diagramId);
  if (hash.startsWith("#snapshot/"))
    return <Reader key={hash} id={hash.slice(10)} />;
  if (hash !== "#editor") return <Dashboard />;
  return (
    <ReactFlowProvider key={key}>
      <Board />
    </ReactFlowProvider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => console.warn("Offline cache unavailable"));
