"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/design/Button";
import { CodexBody } from "@/components/design/CodexBody";
import { consumeSse } from "@/lib/sse";

type StreamEvent =
  | { type: "start"; count: number; focus: string; model: string }
  | { type: "delta"; text: string }
  | {
      type: "done";
      filename: string;
      markdownLength: number;
      conceptHeadingCount: number;
    }
  | { type: "error"; message: string };

type Phase = "idle" | "streaming" | "stalled" | "done" | "error";

type Props = {
  slug: string;
};

export function ConceptsForm({ slug }: Props) {
  const router = useRouter();
  const [focus, setFocus] = useState("");
  const [count, setCount] = useState(6);
  const [phase, setPhase] = useState<Phase>("idle");
  const [streamed, setStreamed] = useState("");
  const [error, setError] = useState<string | null>(null);
  const aborterRef = useRef<AbortController | null>(null);

  useEffect(() => () => aborterRef.current?.abort(), []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (count < 1 || count > 10) {
      setError("Count must be between 1 and 10.");
      return;
    }
    setPhase("streaming");
    setStreamed("");
    setError(null);
    const aborter = new AbortController();
    aborterRef.current = aborter;

    let errored = false;
    let navigated = false;

    try {
      const res = await fetch(`/api/brands/${slug}/concepts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count, focus: focus.trim() }),
        signal: aborter.signal,
      });
      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        setPhase("error");
        setError(text || `Generation failed (${res.status}).`);
        return;
      }

      const { sawDoneEvent } = await consumeSse<StreamEvent>(res.body, {
        signal: aborter.signal,
        onStall: () => setPhase("stalled"),
        onEvent: (ev) => {
          if (ev.type === "delta") {
            setStreamed((prev) => prev + ev.text);
          } else if (ev.type === "done") {
            setPhase("done");
            navigated = true;
            const name = ev.filename.replace(/\.md$/, "");
            router.push(`/brands/${slug}/concepts/${encodeURIComponent(name)}`);
            router.refresh();
          } else if (ev.type === "error") {
            errored = true;
            setPhase("error");
            setError(ev.message);
          }
        },
      });

      // Silent completion: stream closed but no done event. The concepts
      // file is on disk under the brand's outputs dir; refresh so the
      // archive listing picks it up. We don't know the new filename so
      // we can't deep-link to the batch — refresh + stay on this page.
      if (!sawDoneEvent && !errored && !navigated && !aborter.signal.aborted) {
        console.warn(
          "[concepts] stream closed without done event; refreshing to surface saved batch",
        );
        setPhase("idle");
        router.refresh();
      }
    } catch (err) {
      if (aborter.signal.aborted) return;
      setError(err instanceof Error ? err.message : String(err));
      setPhase("error");
    }
  }

  const streaming = phase === "streaming" || phase === "stalled";

  return (
    <div>
      <form onSubmit={onSubmit}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 120px",
            gap: 40,
            alignItems: "end",
          }}
        >
          <div>
            <label className="field-label">Focus</label>
            <textarea
              className="input-underline"
              rows={2}
              placeholder="Optional — what should the concepts orbit?"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              disabled={streaming}
              style={{ resize: "vertical", minHeight: 40 }}
            />
          </div>
          <div>
            <label className="field-label">Count</label>
            <input
              className="input-underline mono"
              type="number"
              min={1}
              max={10}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              disabled={streaming}
              style={{ fontSize: 18 }}
            />
          </div>
        </div>

        <div style={{ marginTop: 32 }}>
          <Button
            type="submit"
            variant="coral"
            size="lg"
            disabled={streaming}
          >
            {streaming ? "Generating…" : "Generate concepts"}
          </Button>
        </div>

        {phase === "stalled" && (
          <p
            className="ital"
            style={{
              fontSize: 14,
              lineHeight: 1.5,
              color: "var(--ink-3)",
              marginTop: 20,
            }}
          >
            No new content for 30 seconds. The batch may already be saved —
            refresh the Concepts tab to check.
          </p>
        )}

        {error && (
          <p
            className="ital"
            style={{
              fontSize: 14,
              lineHeight: 1.5,
              color: "var(--coral-ink)",
              marginTop: 20,
            }}
          >
            {error}
          </p>
        )}
      </form>

      {streaming && (
        <div
          style={{
            marginTop: 56,
            paddingTop: 28,
            borderTop: "1px solid var(--hairline-soft)",
          }}
        >
          {streamed ? (
            <>
              <CodexBody markdown={streamed} />
              <span
                className="pulse-cursor"
                aria-hidden
                style={{ marginTop: 8 }}
              />
            </>
          ) : (
            <p
              className="ital"
              style={{
                fontSize: 18,
                lineHeight: 1.6,
                color: "var(--ink-3)",
                margin: 0,
              }}
            >
              Reading the Codex…
              <span className="pulse-cursor" aria-hidden />
            </p>
          )}
        </div>
      )}
    </div>
  );
}
