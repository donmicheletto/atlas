"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/design/Button";
import { consumeSse } from "@/lib/sse";

type Kind = "strategic" | "launch";

type StrategicTimeframe = "quarter" | "6_months" | "year";

type StreamPhase = "idle" | "starting" | "streaming" | "stalled" | "error";

type StrategicDone = { type: "done"; filename: string };
type LaunchDone = { type: "done"; filename: string };

type SseEvent =
  | { type: "start"; [k: string]: unknown }
  | { type: "delta"; text: string }
  | StrategicDone
  | LaunchDone
  | { type: "error"; message: string };

const TIMEFRAMES: ReadonlyArray<{ value: StrategicTimeframe; label: string }> = [
  { value: "quarter", label: "Quarter" },
  { value: "6_months", label: "6 months" },
  { value: "year", label: "Year" },
];

export function MarketingForms({ slug }: { slug: string }) {
  const router = useRouter();
  const [focus, setFocus] = useState<Kind>("strategic");
  const [activeKind, setActiveKind] = useState<Kind | null>(null);
  const [phase, setPhase] = useState<StreamPhase>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [byteCount, setByteCount] = useState(0);
  const aborterRef = useRef<AbortController | null>(null);

  // Strategic form fields
  const [timeframe, setTimeframe] = useState<StrategicTimeframe>("quarter");
  const [focusNotes, setFocusNotes] = useState("");

  // Launch form fields
  const [whatLaunching, setWhatLaunching] = useState("");
  const [launchDate, setLaunchDate] = useState("");
  const [additionalContext, setAdditionalContext] = useState("");

  function reset() {
    aborterRef.current?.abort();
    aborterRef.current = null;
    setPhase("idle");
    setActiveKind(null);
    setByteCount(0);
    setErrorMessage(null);
  }

  async function submit(kind: Kind) {
    if (phase === "starting" || phase === "streaming") return;
    setErrorMessage(null);

    let url: string;
    let body: Record<string, string>;
    if (kind === "strategic") {
      url = `/api/brands/${slug}/marketing/strategic`;
      body = { timeframe, focus_notes: focusNotes };
    } else {
      const trimmed = whatLaunching.trim();
      if (!trimmed) {
        setErrorMessage("Tell atlas what's launching first.");
        return;
      }
      url = `/api/brands/${slug}/marketing/launch`;
      body = {
        what_launching: trimmed,
        launch_date: launchDate.trim(),
        additional_context: additionalContext.trim(),
      };
    }

    setActiveKind(kind);
    setPhase("starting");
    setByteCount(0);

    const aborter = new AbortController();
    aborterRef.current = aborter;

    let errored = false;
    let navigated = false;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: aborter.signal,
      });
      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        setPhase("error");
        setErrorMessage(text || `Generate failed (${res.status}).`);
        return;
      }

      const { sawDoneEvent } = await consumeSse<SseEvent>(res.body, {
        signal: aborter.signal,
        onStall: () => setPhase("stalled"),
        onEvent: (ev) => {
          switch (ev.type) {
            case "start":
              setPhase("streaming");
              break;
            case "delta":
              setByteCount((c) => c + (ev as { text: string }).text.length);
              break;
            case "done": {
              const name = (ev as { filename: string }).filename.replace(
                /\.md$/,
                "",
              );
              setPhase("idle");
              navigated = true;
              router.push(`/brands/${slug}/plan/${name}`);
              break;
            }
            case "error":
              errored = true;
              setPhase("error");
              setErrorMessage((ev as { message: string }).message);
              break;
          }
        },
      });

      // Silent completion: stream closed without done event. We don't have
      // the saved filename, so we can't deep-link; refresh the marketing
      // archive so the new plan / campaign shows up there.
      if (
        !sawDoneEvent &&
        !errored &&
        !navigated &&
        !aborter.signal.aborted
      ) {
        console.warn(
          "[marketing] stream closed without done event; refreshing to surface saved output",
        );
        setPhase("idle");
        router.refresh();
      }
    } catch (err) {
      if (aborter.signal.aborted) return;
      setPhase("error");
      setErrorMessage(err instanceof Error ? err.message : String(err));
    }
  }

  const streaming =
    phase === "starting" || phase === "streaming" || phase === "stalled";

  return (
    <div
      className="card"
      style={{ padding: 0, overflow: "hidden", position: "relative" }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1px 1fr",
        }}
      >
        <Column
          kind="strategic"
          title="Strategic plan"
          descriptor="Brief atlas on a window of time. It writes a plan grounded in the Codex."
          modeLabel="Mode · 01"
          focused={focus === "strategic"}
          onFocus={() => setFocus("strategic")}
          ctaLabel="Generate strategic plan"
          onSubmit={() => submit("strategic")}
          disabled={streaming}
        >
          <Field label="Timeframe">
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              {TIMEFRAMES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTimeframe(t.value)}
                  className="mono"
                  style={{
                    fontSize: 13,
                    padding: "8px 14px",
                    borderRadius: 10,
                    border:
                      timeframe === t.value
                        ? "1px solid var(--ink-1)"
                        : "1px solid var(--hairline)",
                    color:
                      timeframe === t.value
                        ? "var(--ink-1)"
                        : "var(--ink-2)",
                    background:
                      timeframe === t.value
                        ? "var(--surface)"
                        : "transparent",
                    cursor: "pointer",
                    fontWeight: 500,
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Focus notes">
            <textarea
              className="input-underline"
              placeholder="What should the plan optimize for? Any constraints?"
              value={focusNotes}
              onChange={(e) => setFocusNotes(e.target.value)}
              rows={3}
              style={{ resize: "vertical", minHeight: 48 }}
            />
          </Field>
        </Column>

        <div style={{ background: "var(--hairline-soft)" }} />

        <Column
          kind="launch"
          title="Launch campaign"
          descriptor="A specific thing is launching. atlas writes the campaign around it."
          modeLabel="Mode · 02"
          focused={focus === "launch"}
          onFocus={() => setFocus("launch")}
          ctaLabel="Generate launch campaign"
          onSubmit={() => submit("launch")}
          disabled={streaming}
        >
          <Field label="What's launching">
            <textarea
              className="input-underline"
              placeholder="Ethiopia Yirgacheffe single-origin"
              value={whatLaunching}
              onChange={(e) => setWhatLaunching(e.target.value)}
              rows={2}
              style={{ resize: "vertical", minHeight: 36 }}
            />
          </Field>
          <Field label="Launch date">
            <input
              className="input-underline"
              placeholder="June 14, 2026"
              value={launchDate}
              onChange={(e) => setLaunchDate(e.target.value)}
            />
          </Field>
          <Field label="Context">
            <textarea
              className="input-underline"
              placeholder="Channels, tone, anything atlas should weigh."
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              rows={3}
              style={{ resize: "vertical", minHeight: 48 }}
            />
          </Field>
        </Column>
      </div>

      {streaming && (
        <StreamingOverlay
          kind={activeKind ?? "strategic"}
          phase={phase}
          byteCount={byteCount}
          onCancel={reset}
        />
      )}

      {phase === "error" && errorMessage && (
        <div
          className="ital"
          style={{
            padding: "16px 28px",
            borderTop: "1px solid var(--hairline-soft)",
            color: "var(--coral-ink)",
            fontSize: 14,
          }}
        >
          {errorMessage}
        </div>
      )}
    </div>
  );
}

// ───── Column ─────────────────────────────────────────────────────────

function Column({
  title,
  descriptor,
  modeLabel,
  focused,
  onFocus,
  ctaLabel,
  onSubmit,
  disabled,
  children,
}: {
  kind: Kind;
  title: string;
  descriptor: string;
  modeLabel: string;
  focused: boolean;
  onFocus: () => void;
  ctaLabel: string;
  onSubmit: () => void;
  disabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      onMouseEnter={onFocus}
      onFocus={onFocus}
      style={{
        padding: "40px 44px 44px",
        background: focused ? "transparent" : "rgba(20,20,15,0.012)",
        transition: "background 200ms var(--ease)",
      }}
    >
      <div
        style={{
          fontSize: 13,
          color: "var(--ink-3)",
          letterSpacing: "-0.005em",
          marginBottom: 14,
          fontWeight: 500,
        }}
      >
        {modeLabel}
      </div>
      <h2
        className="section"
        style={{ fontSize: 26, marginBottom: 10 }}
      >
        {title}
      </h2>
      <p
        className="ital"
        style={{
          fontSize: 16,
          color: "var(--ink-2)",
          margin: "0 0 36px",
          lineHeight: 1.45,
        }}
      >
        {descriptor}
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        {children}
      </div>

      <div style={{ marginTop: 40 }}>
        <Button
          variant={focused ? "coral" : "default"}
          onClick={onSubmit}
          disabled={disabled}
          style={{ width: "100%" }}
        >
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  );
}

// ───── Streaming overlay ─────────────────────────────────────────────

function StreamingOverlay({
  kind,
  phase,
  byteCount,
  onCancel,
}: {
  kind: Kind;
  phase: StreamPhase;
  byteCount: number;
  onCancel: () => void;
}) {
  const label = kind === "strategic" ? "strategic plan" : "launch campaign";
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.88) 100%)",
        backdropFilter: "blur(2px)",
        WebkitBackdropFilter: "blur(2px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        padding: 48,
      }}
    >
      <div
        className="mono"
        style={{
          fontSize: 12,
          letterSpacing: "0.06em",
          color: "var(--ink-3)",
          textTransform: "uppercase",
          fontWeight: 500,
        }}
      >
        Writing the {label}
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 500,
          letterSpacing: "-0.02em",
          color: "var(--ink-1)",
          textAlign: "center",
        }}
      >
        {phase === "starting"
          ? "Reading the Codex…"
          : phase === "stalled"
            ? "Stream stalled"
            : "atlas is writing"}
        {phase !== "stalled" && (
          <span className="pulse-cursor" aria-hidden />
        )}
      </div>
      <div
        className="mono"
        style={{
          fontSize: 11,
          color: "var(--ink-3)",
          letterSpacing: "-0.005em",
        }}
      >
        {phase === "stalled"
          ? `${byteCount.toLocaleString()} chars · no new tokens for 30s`
          : byteCount > 0
            ? `${byteCount.toLocaleString()} chars · stream is live`
            : "Stream opening…"}
      </div>
      <button
        type="button"
        className="btn ghost"
        onClick={onCancel}
        style={{ height: 36, fontSize: 14, padding: "0 2px" }}
      >
        <span
          className="underline"
          style={{ borderColor: "var(--hairline)" }}
        >
          Cancel
        </span>
      </button>
    </div>
  );
}
