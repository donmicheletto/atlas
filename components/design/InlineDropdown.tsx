"use client";

import { useEffect, useRef, useState } from "react";

export type DropdownOption = {
  value: string;
  label: string;
};

type Props = {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
};

/**
 * InlineDropdown — the underlined inline dropdown used in the Settings
 * Models sentence. Renders like a piece of typeset prose; clicks open a
 * small floating Card with the option list.
 */
export function InlineDropdown({ value, options, onChange, ariaLabel }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <span
      ref={ref}
      style={{ position: "relative", display: "inline-block" }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{
          background: "none",
          border: "none",
          padding: 0,
          cursor: "pointer",
          font: "inherit",
          color: "var(--ink-1)",
          borderBottom: "1.5px solid var(--ink-1)",
          paddingBottom: 1,
        }}
      >
        {current?.label ?? value}
        <span
          aria-hidden
          style={{
            marginLeft: 6,
            fontSize: "0.7em",
            color: "var(--ink-2)",
          }}
        >
          ⌄
        </span>
      </button>
      {open && (
        <span
          className="card"
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            left: 0,
            padding: 6,
            minWidth: 220,
            zIndex: 30,
            fontSize: 16,
            letterSpacing: "-0.012em",
            display: "block",
          }}
        >
          {options.map((o) => {
            const selected = o.value === value;
            return (
              <span
                key={o.value}
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                style={{
                  display: "block",
                  padding: "10px 14px",
                  borderRadius: 8,
                  cursor: "pointer",
                  color: selected ? "var(--ink-1)" : "var(--ink-2)",
                  fontWeight: selected ? 500 : 400,
                  background: selected
                    ? "rgba(20,20,15,0.04)"
                    : "transparent",
                  transition: "background 120ms var(--ease)",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "rgba(20,20,15,0.04)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = selected
                    ? "rgba(20,20,15,0.04)"
                    : "transparent")
                }
              >
                {o.label}
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}
