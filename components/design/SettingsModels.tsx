"use client";

import { useState } from "react";
import { InlineDropdown, type DropdownOption } from "@/components/design/InlineDropdown";

const SONNET = "claude-sonnet-4-6";
const OPUS = "claude-opus-4-7";
const HAIKU = "claude-haiku-4-5-20251001";

const MODEL_LABELS: Record<string, string> = {
  [SONNET]: "Sonnet 4.6",
  [OPUS]: "Opus 4.7",
  [HAIKU]: "Haiku 4.5",
};

type ModelKey =
  | "ATLAS_MODEL"
  | "ATLAS_CODEX_MODEL"
  | "ATLAS_CONCEPTS_MODEL"
  | "ATLAS_DECKS_MODEL"
  | "ATLAS_MARKETING_MODEL";

type Props = {
  models: Record<ModelKey, string>;
};

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

export function SettingsModels({ models: initial }: Props) {
  const [models, setModels] = useState<Record<ModelKey, string>>(initial);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function update(key: ModelKey, next: string) {
    setModels((m) => ({ ...m, [key]: next }));
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          models: { [key]: next ? next : null },
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        setStatus({ kind: "error", message: text || `Save failed (${res.status})` });
        return;
      }
      setStatus({ kind: "saved" });
      setTimeout(
        () =>
          setStatus((s) => (s.kind === "saved" ? { kind: "idle" } : s)),
        1800,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setStatus({ kind: "error", message });
    }
  }

  const base = models.ATLAS_MODEL || SONNET;
  const codexEffective = models.ATLAS_CODEX_MODEL || OPUS;
  const conceptsEffective = models.ATLAS_CONCEPTS_MODEL || base;
  const decksEffective = models.ATLAS_DECKS_MODEL || base;
  const marketingEffective = models.ATLAS_MARKETING_MODEL || base;

  return (
    <div style={{ position: "relative" }}>
      <p
        style={{
          fontSize: 22,
          lineHeight: 1.55,
          color: "var(--ink-1)",
          letterSpacing: "-0.012em",
          margin: 0,
          maxWidth: 760,
        }}
      >
        By default, atlas thinks with{" "}
        <InlineDropdown
          value={base}
          ariaLabel="Default model"
          onChange={(v) => update("ATLAS_MODEL", v === SONNET ? "" : v)}
          options={baseOptions()}
        />
        . The Codex synthesizes with{" "}
        <StageDropdown
          stageValue={models.ATLAS_CODEX_MODEL}
          effective={codexEffective}
          fallback={OPUS}
          ariaLabel="Codex model"
          onChange={(v) => update("ATLAS_CODEX_MODEL", v)}
        />
        . Concepts are written with{" "}
        <StageDropdown
          stageValue={models.ATLAS_CONCEPTS_MODEL}
          effective={conceptsEffective}
          fallback={base}
          ariaLabel="Concepts model"
          onChange={(v) => update("ATLAS_CONCEPTS_MODEL", v)}
        />
        . Ad copy with{" "}
        <StageDropdown
          stageValue={models.ATLAS_DECKS_MODEL}
          effective={decksEffective}
          fallback={base}
          ariaLabel="Ad copy model"
          onChange={(v) => update("ATLAS_DECKS_MODEL", v)}
        />
        . Marketing briefs with{" "}
        <StageDropdown
          stageValue={models.ATLAS_MARKETING_MODEL}
          effective={marketingEffective}
          fallback={base}
          ariaLabel="Marketing model"
          onChange={(v) => update("ATLAS_MARKETING_MODEL", v)}
        />
        .
      </p>

      <p
        className="ital"
        style={{
          fontSize: 14,
          lineHeight: 1.5,
          color: "var(--ink-3)",
          marginTop: 20,
          marginBottom: 0,
        }}
      >
        Changes write to <span className="mono">.env.local</span> and take
        effect after the next dev-server reload.
      </p>

      <div
        className="mono"
        style={{
          marginTop: 14,
          fontSize: 11,
          color:
            status.kind === "error"
              ? "var(--coral-ink)"
              : "var(--ink-3)",
          letterSpacing: "-0.005em",
          opacity: status.kind === "idle" ? 0 : 1,
          transition: "opacity 200ms var(--ease)",
          minHeight: 14,
        }}
      >
        {status.kind === "saving"
          ? "Saving…"
          : status.kind === "saved"
            ? "Saved"
            : status.kind === "error"
              ? status.message
              : ""}
      </div>
    </div>
  );
}

// ───── Stage dropdown ────────────────────────────────────────────────

function StageDropdown({
  stageValue,
  effective,
  fallback,
  ariaLabel,
  onChange,
}: {
  stageValue: string;
  effective: string;
  fallback: string;
  ariaLabel?: string;
  onChange: (v: string) => void;
}) {
  const fallbackLabel = MODEL_LABELS[fallback] ?? fallback;
  const options: DropdownOption[] = [
    { value: "", label: `the default (${fallbackLabel})` },
    { value: SONNET, label: MODEL_LABELS[SONNET] },
    { value: OPUS, label: MODEL_LABELS[OPUS] },
    { value: HAIKU, label: MODEL_LABELS[HAIKU] },
  ];
  // Always include the effective model in the option list so the user
  // sees what's actually configured even if it's a custom string in
  // .env.local that doesn't match a known model id.
  if (!MODEL_LABELS[effective] && stageValue) {
    options.push({ value: stageValue, label: stageValue });
  }
  return (
    <InlineDropdown
      value={stageValue}
      options={options}
      ariaLabel={ariaLabel}
      onChange={onChange}
    />
  );
}

function baseOptions(): DropdownOption[] {
  return [
    { value: SONNET, label: MODEL_LABELS[SONNET] },
    { value: OPUS, label: MODEL_LABELS[OPUS] },
    { value: HAIKU, label: MODEL_LABELS[HAIKU] },
  ];
}
