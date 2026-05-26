"use client";

import { useState } from "react";
import { Button } from "@/components/design/Button";

type Props = {
  hasInitialKey: boolean;
  initialMasked: string;
};

type TestResult =
  | { ok: true; model: string; ms: number }
  | { ok: false; message: string; ms: number };

export function SettingsCredentials({ hasInitialKey, initialMasked }: Props) {
  const [value, setValue] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<"save" | "test" | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(hasInitialKey);
  const [masked, setMasked] = useState(initialMasked);
  const [test, setTest] = useState<TestResult | null>(null);

  async function save() {
    const trimmed = value.trim();
    if (!trimmed) {
      setSavedMessage("Enter a key first.");
      return;
    }
    setBusy("save");
    setSavedMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: trimmed }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        setSavedMessage(text || `Save failed (${res.status})`);
        return;
      }
      setHasKey(true);
      setMasked(mask(trimmed));
      setValue("");
      setShow(false);
      setSavedMessage("Saved to .env.local.");
    } finally {
      setBusy(null);
    }
  }

  async function testConnection() {
    setBusy("test");
    setTest(null);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: value.trim() || undefined }),
      });
      const data = (await res.json()) as
        | { ok: true; model: string }
        | { ok: false; message: string };
      const ms = Math.round(performance.now() - t0);
      if (data.ok) {
        setTest({ ok: true, model: data.model, ms });
      } else {
        setTest({ ok: false, message: data.message, ms });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setTest({
        ok: false,
        message,
        ms: Math.round(performance.now() - t0),
      });
    } finally {
      setBusy(null);
    }
  }

  const canTest = Boolean(value.trim() || hasKey) && busy === null;
  const canSave = Boolean(value.trim()) && busy === null;

  return (
    <>
      <p
        className="body"
        style={{ marginBottom: 32, maxWidth: 620, fontSize: 16 }}
      >
        atlas calls the model API directly from your machine. The key
        never leaves this device.
      </p>

      <label
        className="field-label"
        style={{ textTransform: "uppercase", letterSpacing: "0.05em" }}
      >
        Anthropic API key
      </label>

      {hasKey && !value && (
        <div
          className="mono"
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            marginBottom: 10,
            letterSpacing: "0.02em",
          }}
        >
          {masked || "set"} · stored in .env.local
        </div>
      )}

      <div className="row" style={{ gap: 12, alignItems: "flex-end" }}>
        <input
          className="input-underline mono"
          style={{
            fontSize: 16,
            letterSpacing: "0.04em",
            flex: 1,
          }}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setSavedMessage(null);
            setTest(null);
          }}
          placeholder={
            hasKey
              ? "sk-ant-… enter a new key to replace"
              : "sk-ant-api03-……"
          }
          autoComplete="off"
          disabled={busy !== null}
        />
        <button
          type="button"
          className="btn ghost"
          style={{ height: 44, fontSize: 14, padding: "0 10px" }}
          onClick={() => setShow((s) => !s)}
          disabled={!value}
        >
          <span
            className="underline"
            style={{ borderColor: "var(--hairline)" }}
          >
            {show ? "Hide" : "Show"}
          </span>
        </button>
      </div>

      <div
        className="row"
        style={{ marginTop: 28, gap: 14, alignItems: "center", flexWrap: "wrap" }}
      >
        <Button
          variant="coral"
          onClick={save}
          disabled={!canSave}
          style={{ height: 48, fontSize: 15, padding: "0 22px" }}
        >
          {busy === "save" ? "Saving…" : hasKey ? "Replace key" : "Save key"}
        </Button>
        <Button
          onClick={testConnection}
          disabled={!canTest}
          style={{ height: 48, fontSize: 15, padding: "0 22px" }}
        >
          {busy === "test" ? "Testing…" : "Test connection"}
        </Button>
        {test && (
          <span
            className="mono"
            style={{
              fontSize: 12,
              color: test.ok ? "var(--ink-3)" : "var(--coral-ink)",
              letterSpacing: "-0.005em",
            }}
          >
            {test.ok
              ? `Connected · ${test.model} · ${test.ms} ms`
              : `Failed · ${test.message}`}
          </span>
        )}
      </div>

      {savedMessage && (
        <p
          className="ital"
          style={{
            fontSize: 14,
            color: "var(--ink-3)",
            marginTop: 18,
            lineHeight: 1.4,
          }}
        >
          {savedMessage}
        </p>
      )}
    </>
  );
}

function mask(value: string): string {
  if (value.length <= 12) return "•".repeat(value.length);
  return `${value.slice(0, 7)}…${value.slice(-4)}`;
}
