"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CodexBody } from "@/components/design/CodexBody";
import { Button } from "@/components/design/Button";
import { Card } from "@/components/design/Card";
import { consumeSse } from "@/lib/sse";

type Phase = "idle" | "starting" | "streaming" | "error" | "stalled";

type StreamEvent =
  | { type: "start"; sources: string[]; brand: string; model: string }
  | { type: "delta"; text: string }
  | {
      type: "done";
      updatedAt: string;
      markdownLength: number;
      jsonKeys: string[];
    }
  | { type: "error"; message: string };

const MD_DELIM = "===MARKDOWN===";

type Props = {
  slug: string;
  brandName: string;
  positioning: string | null;
  initialMarkdown: string | null;
  initialUpdatedAt: string | null;
  sourceCount: number;
};

export function CodexView({
  slug,
  brandName,
  positioning,
  initialMarkdown,
  initialUpdatedAt,
  sourceCount,
}: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [buffer, setBuffer] = useState("");
  const [model, setModel] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const aborterRef = useRef<AbortController | null>(null);

  // Stop any in-flight stream on unmount.
  useEffect(() => () => aborterRef.current?.abort(), []);

  async function startBuild() {
    if (phase === "starting" || phase === "streaming") return;
    setPhase("starting");
    setBuffer("");
    setErrorMessage(null);

    const aborter = new AbortController();
    aborterRef.current = aborter;

    let errored = false;

    try {
      const res = await fetch(`/api/brands/${slug}/build`, {
        method: "POST",
        signal: aborter.signal,
      });
      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        setPhase("error");
        setErrorMessage(text || `Build failed with status ${res.status}.`);
        return;
      }

      const { sawDoneEvent } = await consumeSse<StreamEvent>(res.body, {
        signal: aborter.signal,
        onStall: () => setPhase("stalled"),
        onEvent: (ev) => {
          switch (ev.type) {
            case "start":
              setPhase("streaming");
              setModel(ev.model);
              break;
            case "delta":
              setBuffer((prev) => prev + ev.text);
              break;
            case "done":
              setPhase("idle");
              setBuffer("");
              router.refresh();
              break;
            case "error":
              errored = true;
              setPhase("error");
              setErrorMessage(ev.message);
              break;
          }
        },
      });

      // Silent completion: server closed the stream gracefully but never
      // emitted a `done` event. Codex synthesis writes the files to disk
      // before yielding done; if that yield is dropped (HTTP buffering,
      // SDK race, etc.) the page would hang on "Synthesizing…" forever
      // even though the new codex.md is on disk. Recover by refreshing.
      if (!sawDoneEvent && !errored && !aborter.signal.aborted) {
        console.warn(
          "[codex] stream closed without done event; treating as silent completion",
        );
        setPhase("idle");
        setBuffer("");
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

  // While streaming, show only the markdown portion of the model
  // output. The model emits ===JSON=== { ... } ===MARKDOWN=== { ... }
  // — we slice everything from MD_DELIM onward, falling back to a
  // quiet "Reading sources…" line until the delimiter arrives.
  const liveMarkdown = (() => {
    if (!streaming) return null;
    const idx = buffer.indexOf(MD_DELIM);
    if (idx === -1) return "";
    return buffer.slice(idx + MD_DELIM.length).replace(/^\s*\n/, "");
  })();

  // No codex on disk and no in-flight build → empty state.
  if (!streaming && !initialMarkdown && phase !== "error") {
    return (
      <EmptyState onBuild={startBuild} />
    );
  }

  const sectionCount = initialMarkdown
    ? countSections(initialMarkdown)
    : null;
  const wordCount = initialMarkdown ? countWords(initialMarkdown) : null;

  return (
    <Card style={{ padding: "40px 64px 64px", position: "relative" }}>
      {/* Document chrome */}
      <div
        className="row"
        style={{
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 40,
          paddingBottom: 24,
          borderBottom: "1px solid var(--hairline-soft)",
          gap: 24,
          flexWrap: "wrap",
        }}
      >
        <div
          className="row"
          style={{ gap: 18, alignItems: "baseline", flexWrap: "wrap" }}
        >
          <span
            style={{
              fontSize: 13,
              color: "var(--ink-3)",
              letterSpacing: "-0.005em",
              fontWeight: 500,
            }}
          >
            Codex
          </span>
          <span
            className="mono"
            style={{
              fontSize: 11,
              color: "var(--ink-3)",
              letterSpacing: "-0.005em",
            }}
          >
            {streaming
              ? "Synthesizing…"
              : initialUpdatedAt
                ? `Last synthesized ${formatDate(initialUpdatedAt)}`
                : "—"}
          </span>
          {!streaming && sectionCount !== null && wordCount !== null && (
            <span
              className="mono"
              style={{
                fontSize: 11,
                color: "var(--ink-3)",
                letterSpacing: "-0.005em",
              }}
            >
              {sectionCount} {sectionCount === 1 ? "section" : "sections"} ·
              ~{wordCount.toLocaleString()} words
            </span>
          )}
        </div>
        <Button
          variant="coral"
          onClick={startBuild}
          disabled={streaming}
          style={{ height: 44, fontSize: 14, padding: "0 20px" }}
        >
          {streaming ? "Synthesizing…" : "Rebuild Codex"}
        </Button>
      </div>

      {/* Document */}
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <h2
          style={{
            fontSize: 40,
            fontWeight: 500,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
            margin: "0 0 6px",
            color: "var(--ink-1)",
          }}
        >
          {brandName}
        </h2>
        {positioning && (
          <p
            className="ital"
            style={{
              fontSize: 18,
              color: "var(--ink-2)",
              margin: "0 0 48px",
              letterSpacing: "-0.005em",
            }}
          >
            {positioning}
          </p>
        )}

        {/* Either streaming text, an idle static render, or — in the
            very first moment after Rebuild before the delta arrives —
            a quiet "Reading sources…" line. */}
        {streaming && liveMarkdown !== null && liveMarkdown.length > 0 && (
          <>
            <CodexBody markdown={liveMarkdown} />
            <span
              className="pulse-cursor"
              aria-hidden
              style={{ marginTop: 8 }}
            />
          </>
        )}

        {streaming && (liveMarkdown === null || liveMarkdown.length === 0) && (
          <p
            className="ital"
            style={{
              fontSize: 18,
              color: "var(--ink-3)",
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            Reading sources…
            <span className="pulse-cursor" aria-hidden />
          </p>
        )}

        {!streaming && initialMarkdown && (
          <CodexBody markdown={initialMarkdown} />
        )}

        {phase === "stalled" && (
          <div style={{ marginTop: 24 }}>
            <p
              className="ital"
              style={{
                fontSize: 16,
                color: "var(--ink-3)",
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              No new content for 30 seconds. The build may have completed
              already — refresh to see the result, or wait if you can still
              see tokens streaming above.
            </p>
            <div style={{ marginTop: 12 }}>
              <Button
                variant="default"
                onClick={() => {
                  aborterRef.current?.abort();
                  router.refresh();
                }}
                style={{ height: 36, fontSize: 13, padding: "0 16px" }}
              >
                Refresh now
              </Button>
            </div>
          </div>
        )}

        {phase === "error" && errorMessage && (
          <div style={{ marginTop: 24 }}>
            <p
              className="ital"
              style={{
                fontSize: 16,
                color: "var(--coral-ink)",
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              {errorMessage}
            </p>
            <div style={{ marginTop: 12 }}>
              <Button
                variant="coral"
                onClick={startBuild}
                style={{ height: 36, fontSize: 13, padding: "0 16px" }}
              >
                Retry
              </Button>
            </div>
          </div>
        )}

        {/* Footer marks */}
        {!streaming && initialMarkdown && (
          <div
            className="mono"
            style={{
              marginTop: 56,
              paddingTop: 24,
              borderTop: "1px solid var(--hairline-soft)",
              display: "flex",
              justifyContent: "space-between",
              fontSize: 11,
              color: "var(--ink-3)",
              letterSpacing: "-0.005em",
            }}
          >
            <span>
              Synthesized from {sourceCount}{" "}
              {sourceCount === 1 ? "source" : "sources"}
            </span>
            <span>atlas{model ? ` · ${model}` : ""}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

// ───── Empty state ────────────────────────────────────────────────────

function EmptyState({ onBuild }: { onBuild: () => void }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "80px 0" }}>
      <Card style={{ padding: "56px 64px", textAlign: "center", maxWidth: 560 }}>
        <h2 className="section" style={{ marginBottom: 12 }}>
          Build the Codex
        </h2>
        <p className="body" style={{ marginBottom: 28 }}>
          atlas will read every ingested source and synthesize a single
          strategic reference — voice, beliefs, refusals, proven
          patterns. The result lives at this URL.
        </p>
        <Button variant="coral" onClick={onBuild}>
          Build the Codex
        </Button>
      </Card>
    </div>
  );
}

// ───── Utilities ─────────────────────────────────────────────────────

function countSections(md: string): number {
  // Top-level numbered sections in the codex use "## " prefix.
  return (md.match(/^##\s+/gm) ?? []).length;
}

function countWords(md: string): number {
  const stripped = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/[#*_>]/g, " ")
    .replace(/\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!stripped) return 0;
  return stripped.split(" ").length;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${date} · ${time}`;
}
