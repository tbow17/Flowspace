import { useEffect } from "react";
import { get, set, travel, select, type Tool } from "./store";
import { copy, paste, remove, all, group, ungroup } from "./actions";
import { save } from "./storage";
export const keys: Record<string, Tool> = {
  v: "Select",
  p: "Stroke",
  h: "Pan",
  r: "Rectangle",
  n: "Rounded",
  a: "Connect",
  t: "Text",
  s: "Note",
  g: "Group",
};
export function useKeys() {
  useEffect(() => {
    function press(e: KeyboardEvent) {
      const target = e.target as HTMLElement,
        k = e.key.toLowerCase(),
        mod = e.ctrlKey || e.metaKey;
      if (target.closest("input,textarea,select,[contenteditable]")) {
        if (k === "escape") {
          target.blur();
          set({ menu: "" });
        }
        return;
      }
      if (e.altKey) return;
      if (k === "escape") {
        select([]);
        set({ menu: "", edit: "", tool: "Select", message: "" });
        return;
      }
      if (mod) {
        const actions: Record<string, () => unknown> = {
          z: () => travel(e.shiftKey),
          y: () => travel(true),
          a: all,
          c: copy,
          v: () => paste(),
          d: () => paste(true),
          g: e.shiftKey ? ungroup : group,
          s: save,
          f: () => set({ menu: "Search" }),
        };
        if (Object.hasOwn(actions, k)) {
          e.preventDefault();
          actions[k]();
        }
      } else if (k === "delete" || k === "backspace") {
        e.preventDefault();
        remove();
      } else if (Object.hasOwn(keys, k)) {
        set({ tool: keys[k], menu: "" });
      } else if (k === "?") set({ menu: "Keyboard" });
      else if (
        k === "enter" &&
        get().p.nodes.find((n) => n.selected) &&
        !target.closest("button")
      )
        set({ panel: true });
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
}
