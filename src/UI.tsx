import { type ReactNode, type ButtonHTMLAttributes } from "react";
import { X } from "lucide-react";
import { get, set } from "./store";
export function B({
  title,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { title: string }) {
  return (
    <button aria-label={title} title={title} {...props}>
      {children}
    </button>
  );
}
export function Panel({
  title,
  children,
  close = () => set({ menu: "" }),
  className = "",
}: {
  title: string;
  children: ReactNode;
  close?: () => void;
  className?: string;
}) {
  return (
    <section className={"surface panel " + className} aria-label={title}>
      <div className="flex items-center justify-between mb-3">
        <strong>{title}</strong>
        <B title="Close" onClick={close}>
          <X />
        </B>
      </div>
      {children}
    </section>
  );
}
export function toggle(menu: string) {
  set({ menu: get().menu === menu ? "" : menu });
}
export function Field({
  label,
  value,
  options,
  update,
  type = "text",
  min = 1,
  max = 50000,
}: {
  label: string;
  value: string | number;
  options?: readonly string[];
  update: (value: string) => void;
  type?: string;
  min?: number;
  max?: number;
}) {
  return (
    <label className="field">
      {label}
      {options ? (
        <select
          aria-label={label}
          value={value}
          onChange={(e) => update(e.target.value)}
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {o || "None"}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          aria-label={label}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      ) : type === "number" ? (
        <input
          aria-label={label}
          key={value}
          type="number"
          min={min}
          max={max}
          step="any"
          defaultValue={value}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={(e) => {
            if (e.target.value && e.target.validity.valid)
              update(e.target.value);
            else e.target.value = String(value);
          }}
        />
      ) : (
        <input
          aria-label={label}
          type={type}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      )}
    </label>
  );
}
export function canvasPadding(minimap: boolean) {
  if (window.innerHeight < 540) return 0.26;
  if (window.innerWidth < 680)
    return {
      left: "76px",
      right: "18px",
      top: "45px",
      bottom: "120px",
    } as const;
  return {
    left: "110px",
    right: "78px",
    top: "70px",
    bottom: minimap ? "152px" : "80px",
  } as const;
}
