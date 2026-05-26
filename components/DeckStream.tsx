"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/design/Card";
import { CodexBody } from "@/components/design/CodexBody";
import { consumeSse } from "@/lib/sse";

type StreamEvent =
  | {
      type: "start";
      conceptFile: string;
      conceptN: number;
      conceptTitle: string;
      model: string;
    }
  | { type: "delta"; text: string }
  | {
      type: "done";
      filename: string;
      markdownLength: number;
      sectionHeadingCount: number;
    }
  | { type: "error"; message: string };

type Phase = "starting" | "streaming" | "stalled" | "done" | "error";

type Props = {
  slug: string;
  conceptFile: string;
  conceptN: number;
};

/**
 * DeckStream — editorial streaming surface for ad copy expansion.
 *
 * Renders inside the standard /ad-copy/new page chrome: a Card with a
 * mono status strip on top and CodexBody-rendered prose underneath,
 * with a pulse-cursor while streaming. On done, routes to the saved
 * deck's reader. Errors render inside the card as italic coral copy
 * with whatever partial text already streamed above them.
 */
export function DeckStream({ slug, conceptFile, conceptN }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("starting");
  const [meta, setMeta] = useState<{ conceptTitle: string } | null>(null);
  const [text, setText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Same dev-strict-mode dedupe rationale as OnboardFlow's StepSynthesize:
  // double-firing this effect produces two concurrent deck builds that
  // race on writeText to the same output file. Gate with startedRef and
  // skip the abort-on-cleanup so strict mode doesn't kill the only fetch.
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      try {
        const res = await fetch(`/api/brands/${slug}/decks`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ conceptFile, conceptN }),
        });
        if (!res.ok || !res.body) {
          const t = await res.text().catch(() => "");
          setPhase("error");
          setErrorMessage(
            t || `Ad copy generation failed with status ${res.status}.`,
          );
          return;
        }

        let errored = false;
        let navigated = false;

        const { sawDoneEvent } = await consumeSse<StreamEvent>(res.body, {
          onStall: () => setPhase("stalled"),
          onEvent: (ev) => {
            switch (ev.type) {
              case "start":
                setPhase("streaming");
                setMeta({ conceptTitle: ev.conceptTitle });
                break;
              case "delta":
                setText((prev) => prev + ev.text);
                break;
              case "done": {
                setPhase("done");
                navigated = true;
                const deckName = ev.filename.replace(/\.md$/, "");
                router.push(
                  `/brands/${slug}/ad-copy/${encodeURIComponent(deckName)}`,
                );
                router.refresh();
                break;
              }
              case "error":
                errored = true;
                setPhase("error");
                setErrorMessage(ev.message);
                break;
            }
          },
        });

        // Silent completion: stream closed without done event. We don't
        // know the saved deck filename, so we can't navigate — surface a
        // refresh prompt via the stalled state and let the user navigate
        // from the ad-copy archive.
        if (!sawDoneEvent && !errored && !navigated) {
          console.warn(
            "[deck] stream closed without done event; surfacing stalled prompt",
          );
          setPhase("stalled");
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setPhase("error");
        setErrorMessage(message);
      }
    })();
  }, [slug, conceptFile, conceptN, router]);

  const statusLabel = (() => {
    if (phase === "starting") return `Loading concept ${conceptN}`;
    if (phase === "streaming")
      return meta?.conceptTitle
        ? `Writing ad copy · ${meta.conceptTitle}`
        : "Writing ad copy";
    if (phase === "stalled") return "Ad copy · stream stalled";
    if (phase === "done") return "Saved";
    return "Ad copy · failed";
  })();

  return (
    <Card style={{ padding: "40px 64px 56px", position: "relative" }}>
      <div
        className="mono"
        style={{
          fontSize: 11,
          color: phase === "error" ? "var(--coral-ink)" : "var(--ink-3)",
          letterSpacing: "0.05em",
          textTransform: "uppercase",
          fontWeight: 500,
          marginBottom: 32,
        }}
      >
        {statusLabel}
      </div>

      {text ? (
        <>
          <CodexBody markdown={text} />
          {phase === "streaming" && (
            <span
              className="pulse-cursor"
              aria-hidden
              style={{ display: "inline-block", marginTop: 12 }}
            />
          )}
        </>
      ) : (
        <p
          className="ital"
          style={{
            fontSize: 18,
            lineHeight: 1.6,
            color: "var(--ink-3)",
            margin: 0,
            letterSpacing: "-0.005em",
          }}
        >
          {phase === "error"
            ? "Generation failed before any tokens arrived."
            : phase === "stalled"
              ? "Stream stalled before any tokens arrived."
              : "Waiting for the first tokens…"}
          {phase !== "error" && phase !== "stalled" && (
            <span className="pulse-cursor" aria-hidden />
          )}
        </p>
      )}

      {phase === "stalled" && (
        <p
          className="ital"
          style={{
            fontSize: 14,
            lineHeight: 1.5,
            color: "var(--ink-3)",
            marginTop: 16,
            letterSpacing: "-0.005em",
          }}
        >
          No new content for 30 seconds. The deck may already be saved —
          check the Ad copy archive.
        </p>
      )}

      {phase === "error" && errorMessage && (
        <p
          className="ital"
          style={{
            fontSize: 16,
            lineHeight: 1.5,
            color: "var(--coral-ink)",
            marginTop: 24,
            letterSpacing: "-0.005em",
          }}
        >
          {errorMessage}
        </p>
      )}
    </Card>
  );
}
