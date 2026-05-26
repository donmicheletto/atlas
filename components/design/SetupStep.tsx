"use client";

import { useState } from "react";

/**
 * SetupStep — the inline "Step 00 · Setup" row on the home tutorial.
 *
 * One underlined password input + a quiet ghost button. The button
 * label flips between "Save key" and "Saved" once a write to
 * /api/settings succeeds.
 *
 * `hasInitialKey` comes from the server (was a key already in
 * .env.local at render time?). When true, the row mounts in the
 * "Saved" state with an empty input so the user can either trust the
 * stored value or paste a fresh one. Typing flips the row back to
 * "Save key" so the next save is explicit.
 */
export function SetupStep({ hasInitialKey }: { hasInitialKey: boolean }) {
  const [key, setKey] = useState("");
  const [saved, setSaved] = useState(hasInitialKey);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = key.length > 0 && !saved;

  async function onSave() {
    if (!key.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: key.trim() }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(body?.error ?? `Save failed (${res.status})`);
      }
      setSaved(true);
      setKey("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaved(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      style={{
        marginBottom: 32,
        padding: "28px 4px",
        borderTop: "1px solid var(--hairline-soft)",
        borderBottom: "1px solid var(--hairline-soft)",
        display: "grid",
        gridTemplateColumns: "220px 1fr auto",
        alignItems: "center",
        gap: 48,
      }}
    >
      <div>
        <div
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            fontWeight: 500,
            letterSpacing: "-0.005em",
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "var(--coral)",
            }}
          />
          Step 00 · Setup
        </div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 500,
            color: "var(--ink-1)",
            letterSpacing: "-0.016em",
          }}
        >
          Add your API key
        </div>
      </div>

      <div style={{ position: "relative" }}>
        <input
          className="input-underline mono"
          style={{
            fontSize: 15,
            letterSpacing: "0.04em",
            padding: "6px 0 10px",
            borderBottomColor: key ? "var(--ink-1)" : "var(--hairline)",
          }}
          type="password"
          placeholder={
            hasInitialKey && !dirty
              ? "Key on file — paste to replace"
              : "sk-ant-api03-……"
          }
          value={key}
          onChange={(e) => {
            setKey(e.target.value);
            setSaved(false);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSave();
          }}
          disabled={saving}
          autoComplete="off"
        />
        {error && (
          <div
            className="mono"
            style={{
              fontSize: 12,
              color: "var(--coral-ink)",
              marginTop: 6,
            }}
          >
            {error}
          </div>
        )}
      </div>

      <button
        className="btn ghost"
        style={{
          height: 36,
          fontSize: 14,
          padding: "0 2px",
          color:
            dirty && !saving ? "var(--coral-ink)" : "var(--ink-3)",
        }}
        onClick={onSave}
        disabled={saving || !dirty}
      >
        <span
          className="underline"
          style={{
            borderColor:
              dirty && !saving ? "var(--coral)" : "var(--hairline)",
          }}
        >
          {saving ? "Saving…" : saved && !dirty ? "Saved" : "Save key"}
        </span>
      </button>
    </div>
  );
}
