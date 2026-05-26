"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/design/Button";
import { AddSources, type AddedSource } from "@/components/design/AddSources";
import { consumeSse } from "@/lib/sse";

const OPEN_EVENT = "atlas:open-onboard";

type Step = "name" | "sources" | "synthesize" | "done";

type Created = { slug: string; name: string };

/**
 * OnboardFlow — four-step modal for creating a brand end-to-end.
 *
 * Step 1 · Name      — POST /api/brands → captures { slug, name }.
 * Step 2 · Sources   — AddSources panel against the new brand. Real
 *                      ingestion against the four endpoints.
 *                      "Build the Codex from N sources" advances.
 * Step 3 · Synthesize — POST /api/brands/[slug]/build SSE.
 *                       Progress ticks render coral-tinted as deltas
 *                       arrive; on done step 4 lands automatically.
 * Step 4 · Done      — Confirmation + "Open the brand" coral CTA
 *                      that closes the modal and lands at /sources.
 *
 * Triggered by dispatching `atlas:open-onboard` on window — see
 * openOnboardFlow().
 */
export function OnboardFlow() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [addedSources, setAddedSources] = useState<AddedSource[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onOpen() {
      reset();
      setOpen(true);
    }
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (open && step === "name") {
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open, step]);

  function reset() {
    setStep("name");
    setName("");
    setSubmitting(false);
    setError(null);
    setCreated(null);
    setAddedSources([]);
  }

  function close() {
    setOpen(false);
  }

  async function createBrand() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give the brand a name first.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/brands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await res.json()) as
        | { brand: { slug: string; name: string } }
        | { error: string };
      if (!res.ok || !("brand" in data)) {
        setError(
          "error" in data
            ? data.error
            : `Couldn't create the brand (${res.status}).`,
        );
        return;
      }
      setCreated({ slug: data.brand.slug, name: data.brand.name });
      setStep("sources");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  function openTheBrand() {
    if (!created) return;
    const slug = created.slug;
    close();
    router.push(`/brands/${slug}/sources`);
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Onboard a new brand"
      onClick={(e) => {
        if (e.target === e.currentTarget && step !== "synthesize") close();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        background: "rgba(20, 20, 15, 0.18)",
        backdropFilter: "saturate(140%) blur(8px)",
        WebkitBackdropFilter: "saturate(140%) blur(8px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "64px 32px 32px",
        overflowY: "auto",
        animation: "fadeIn 240ms var(--ease)",
      }}
    >
      <div
        className="card fade-in"
        style={{
          width: "100%",
          maxWidth: 880,
          padding: 0,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Header step={step} canClose={step !== "synthesize"} onClose={close} />

        <div style={{ padding: "48px 56px 40px", minHeight: 420 }}>
          {step === "name" && (
            <StepName
              name={name}
              setName={setName}
              error={error}
              submitting={submitting}
              inputRef={inputRef}
              onSubmit={createBrand}
            />
          )}
          {step === "sources" && created && (
            <StepSources
              slug={created.slug}
              onAddedChange={setAddedSources}
            />
          )}
          {step === "synthesize" && created && (
            <StepSynthesize
              slug={created.slug}
              brandName={created.name}
              onDone={() => setStep("done")}
              onError={(message) => {
                setError(message);
                setStep("sources");
              }}
            />
          )}
          {step === "done" && created && (
            <StepDone
              brandName={created.name}
              sourceCount={addedSources.length}
            />
          )}
        </div>

        <Footer
          step={step}
          addedCount={addedSources.length}
          submitting={submitting}
          canContinue={Boolean(name.trim())}
          onCancel={close}
          onBack={() => setStep("name")}
          onContinueFromName={createBrand}
          onContinueFromSources={() => setStep("synthesize")}
          onOpenTheBrand={openTheBrand}
        />
      </div>
    </div>
  );
}

// ───── Header / step dots ────────────────────────────────────────────

function Header({
  step,
  canClose,
  onClose,
}: {
  step: Step;
  canClose: boolean;
  onClose: () => void;
}) {
  return (
    <div
      style={{
        padding: "28px 40px 24px",
        borderBottom: "1px solid var(--hairline-soft)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div>
        <div
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            fontWeight: 500,
            marginBottom: 6,
          }}
        >
          <span style={{ color: "var(--coral)" }}>·</span> Onboard a new brand
        </div>
        <StepDots step={step} />
      </div>
      {canClose && (
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          title="Close (Esc)"
          aria-label="Close"
          style={{ width: 40, height: 40 }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}

const STEP_ORDER: Step[] = ["name", "sources", "synthesize", "done"];

function StepDots({ step }: { step: Step }) {
  const current = STEP_ORDER.indexOf(step) + 1;
  const total = STEP_ORDER.length;
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      {STEP_ORDER.map((_, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "now" : "next";
        return (
          <div
            key={n}
            style={{
              width: state === "now" ? 22 : 6,
              height: 6,
              borderRadius: 3,
              background:
                state === "now"
                  ? "var(--coral)"
                  : state === "done"
                    ? "var(--ink-2)"
                    : "var(--hairline)",
              transition: "all 280ms var(--ease)",
            }}
          />
        );
      })}
      <span
        style={{
          fontSize: 12,
          color: "var(--ink-3)",
          marginLeft: 8,
          letterSpacing: "-0.005em",
        }}
      >
        Step {current} of {total}
      </span>
    </div>
  );
}

// ───── Footer ────────────────────────────────────────────────────────

function Footer({
  step,
  addedCount,
  submitting,
  canContinue,
  onCancel,
  onBack,
  onContinueFromName,
  onContinueFromSources,
  onOpenTheBrand,
}: {
  step: Step;
  addedCount: number;
  submitting: boolean;
  canContinue: boolean;
  onCancel: () => void;
  onBack: () => void;
  onContinueFromName: () => void;
  onContinueFromSources: () => void;
  onOpenTheBrand: () => void;
}) {
  return (
    <div
      style={{
        padding: "20px 40px",
        borderTop: "1px solid var(--hairline-soft)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        background: "rgba(20,20,15,0.015)",
      }}
    >
      {step === "name" && (
        <>
          <button
            type="button"
            className="btn ghost"
            onClick={onCancel}
            style={{ height: 44, fontSize: 14, padding: "0 4px" }}
          >
            <span
              className="underline"
              style={{ borderColor: "var(--hairline)" }}
            >
              Cancel
            </span>
          </button>
          <Button
            variant="coral"
            onClick={onContinueFromName}
            disabled={!canContinue || submitting}
            style={{ height: 52, fontSize: 15, padding: "0 26px" }}
          >
            {submitting ? "Creating…" : "Continue"}
          </Button>
        </>
      )}

      {step === "sources" && (
        <>
          <button
            type="button"
            className="btn ghost"
            onClick={onBack}
            style={{ height: 44, fontSize: 14, padding: "0 4px" }}
          >
            <span
              className="underline"
              style={{ borderColor: "var(--hairline)" }}
            >
              Back
            </span>
          </button>
          <Button
            variant="coral"
            onClick={onContinueFromSources}
            disabled={addedCount === 0}
            style={{ height: 52, fontSize: 15, padding: "0 26px" }}
          >
            {addedCount === 0
              ? "Add at least one source"
              : `Build the Codex from ${addedCount} ${
                  addedCount === 1 ? "source" : "sources"
                }`}
          </Button>
        </>
      )}

      {step === "synthesize" && (
        <span
          className="mono"
          style={{
            fontSize: 12,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
          }}
        >
          This runs entirely on your machine.
        </span>
      )}

      {step === "done" && (
        <>
          <span />
          <Button
            variant="coral"
            onClick={onOpenTheBrand}
            style={{ height: 52, fontSize: 15, padding: "0 26px" }}
          >
            Open the brand
          </Button>
        </>
      )}
    </div>
  );
}

// ───── Step 1: Name ──────────────────────────────────────────────────

function StepName({
  name,
  setName,
  error,
  submitting,
  inputRef,
  onSubmit,
}: {
  name: string;
  setName: (s: string) => void;
  error: string | null;
  submitting: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSubmit: () => void;
}) {
  return (
    <div>
      <h2
        style={{
          fontSize: 32,
          fontWeight: 500,
          letterSpacing: "-0.024em",
          lineHeight: 1.1,
          margin: "0 0 10px",
          color: "var(--ink-1)",
        }}
      >
        What&apos;s the brand called?
      </h2>
      <p
        className="body"
        style={{ fontSize: 16, marginBottom: 44, maxWidth: 520 }}
      >
        atlas creates a folder for the brand on this machine. Materials,
        the Codex, and every generated brief live there.
      </p>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 36,
          maxWidth: 600,
        }}
      >
        <div>
          <label className="field-label">Brand name</label>
          <input
            ref={inputRef}
            className="input-underline"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && name.trim() && !submitting) {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="The brand name"
            style={{ fontSize: 22 }}
            disabled={submitting}
            autoComplete="off"
          />
        </div>

        {error && (
          <p
            className="ital"
            style={{
              fontSize: 14,
              color: "var(--coral-ink)",
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

// ───── Step 2: Sources ───────────────────────────────────────────────

function StepSources({
  slug,
  onAddedChange,
}: {
  slug: string;
  onAddedChange: (added: AddedSource[]) => void;
}) {
  return (
    <div>
      <h2
        style={{
          fontSize: 32,
          fontWeight: 500,
          letterSpacing: "-0.024em",
          lineHeight: 1.1,
          margin: "0 0 10px",
          color: "var(--ink-1)",
        }}
      >
        Add brand materials
      </h2>
      <p
        className="body"
        style={{ fontSize: 16, marginBottom: 36, maxWidth: 560 }}
      >
        Anything that defines how the brand looks, talks, or thinks. More
        is better — atlas reads everything.
      </p>

      <AddSources slug={slug} onAddedChange={onAddedChange} />
    </div>
  );
}

// ───── Step 3: Synthesize ────────────────────────────────────────────

type BuildEvent =
  | { type: "start"; sources: string[]; brand: string; model: string }
  | { type: "delta"; text: string }
  | { type: "done"; updatedAt: string }
  | { type: "error"; message: string };

const SYNTH_TICKS: ReadonlyArray<{
  at: number;
  label: string;
  detail: string;
}> = [
  { at: 0, label: "Reading documents", detail: "Pulling text and structure off your sources" },
  { at: 800, label: "Indexing language", detail: "Tracking voice, refusals, recurring imagery" },
  { at: 2400, label: "Cross-referencing", detail: "Finding what holds across every source" },
  { at: 4800, label: "Drafting the Codex", detail: "Writing the synthesised reference" },
];

function StepSynthesize({
  slug,
  brandName,
  onDone,
  onError,
}: {
  slug: string;
  brandName: string;
  onDone: () => void;
  onError: (message: string) => void;
}) {
  const [charsSeen, setCharsSeen] = useState(0);
  const [stalled, setStalled] = useState(false);
  const [finished, setFinished] = useState(false);
  // Hold the latest callbacks in refs so the effect doesn't re-run when
  // the parent passes new inline lambdas on every render. The effect only
  // depends on slug.
  const onDoneRef = useRef(onDone);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onDoneRef.current = onDone;
    onErrorRef.current = onError;
  });

  // Module-level guard against the React 18 Strict Mode dev-only
  // double-invocation. The previous fix used a per-effect AbortController
  // with abort-on-cleanup; that pattern aborts the first fetch client-side
  // but Anthropic doesn't honor the abort upstream, so the server keeps
  // running. The strict-mode re-setup then starts a SECOND build, and the
  // two concurrent builds race on writeJson/writeText to the same files
  // (fs.writeFile is not concurrent-safe on Windows). When the second
  // build's writeText blocks on the first build's handle, the `yield done`
  // after the writes never executes — explaining the symptom of all
  // deltas arriving (tick progression to 4800+) but no done event ever
  // reaching the client.
  //
  // The fix: gate the effect on startedRef so only one build runs per
  // fiber. Critically, we do NOT abort on cleanup — strict-mode cleanup
  // would otherwise kill the only fetch, and the re-setup would skip on
  // the startedRef gate, leaving the modal stuck on charsSeen=0. The
  // trade-off is that real component unmount mid-build (which the modal
  // structurally prevents during this step — canClose is false on the
  // synthesize step) leaves a zombie fetch; state updates after unmount
  // are no-ops in React 18 with no console noise.
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      try {
        const res = await fetch(`/api/brands/${slug}/build`, {
          method: "POST",
        });
        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => "");
          onErrorRef.current(text || `Build failed with status ${res.status}.`);
          return;
        }

        let completed = false;
        let errored = false;

        const { sawDoneEvent } = await consumeSse<BuildEvent>(res.body, {
          stallMs: 60_000,
          onStall: () => setStalled(true),
          onEvent: (ev) => {
            // Any event clears a previous stall — tokens are flowing again.
            setStalled(false);
            if (ev.type === "delta") {
              setCharsSeen((c) => c + ev.text.length);
            } else if (ev.type === "done") {
              completed = true;
              // Flip all four ticks to ✓ visually, then transition. The
              // 400ms pause gives the user a beat to see the build
              // genuinely completed rather than snapping straight from
              // "fourth step active" to the confirmation screen.
              setFinished(true);
              setTimeout(() => onDoneRef.current(), 400);
            } else if (ev.type === "error") {
              errored = true;
              onErrorRef.current(ev.message);
            }
          },
        });

        // Silent completion: stream closed gracefully without a done event.
        // The codex.md is already on disk (writeText runs before yield done
        // in buildCodex); advance the step rather than hanging here.
        if (!sawDoneEvent && !completed && !errored) {
          console.warn(
            "[onboard] build stream closed without done event; treating as silent completion",
          );
          setFinished(true);
          setTimeout(() => onDoneRef.current(), 400);
        }
      } catch (err) {
        onErrorRef.current(err instanceof Error ? err.message : String(err));
      }
    })();
  }, [slug]);

  // When the stream completes (done event or silent completion), bump
  // activeTick past the last index so every tick — including the fourth,
  // "Drafting the Codex" — renders as ✓ rather than the spinning red
  // circle that previously stayed lit until the modal advanced.
  const activeTick = finished
    ? SYNTH_TICKS.length
    : (() => {
        for (let i = SYNTH_TICKS.length - 1; i >= 0; i--) {
          if (charsSeen >= SYNTH_TICKS[i].at) return i;
        }
        return 0;
      })();

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 24 }}>
      <h2
        style={{
          fontSize: 32,
          fontWeight: 500,
          letterSpacing: "-0.024em",
          lineHeight: 1.1,
          margin: "0 0 10px",
          textAlign: "center",
          color: "var(--ink-1)",
        }}
      >
        Synthesizing {brandName}…
      </h2>
      <p
        className="body"
        style={{
          fontSize: 15,
          marginBottom: 36,
          textAlign: "center",
          maxWidth: 480,
        }}
      >
        atlas is reading every source and writing the Codex. This usually
        takes 30–90 seconds.
      </p>

      {stalled && (
        <div
          style={{
            width: "100%",
            maxWidth: 480,
            marginBottom: 24,
            padding: "14px 18px",
            background: "rgba(255,90,69,0.06)",
            border: "1px solid rgba(255,90,69,0.2)",
            borderRadius: 8,
          }}
        >
          <p
            className="ital"
            style={{
              fontSize: 14,
              lineHeight: 1.5,
              color: "var(--ink-2)",
              margin: "0 0 10px",
            }}
          >
            No new tokens for 60 seconds. The build may have completed in
            the background — the new Codex is on disk under the brand
            folder either way.
          </p>
          <Button
            variant="coral"
            onClick={() => {
              window.location.assign(`/brands/${slug}/codex`);
            }}
            style={{ height: 36, fontSize: 13, padding: "0 16px" }}
          >
            Close and open the brand
          </Button>
        </div>
      )}

      <div style={{ width: "100%", maxWidth: 480 }}>
        {SYNTH_TICKS.map((t, i) => {
          const done = i < activeTick;
          const now = i === activeTick;
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 14,
                padding: "10px 0",
                borderTop: i === 0 ? "none" : "1px solid var(--hairline-soft)",
                opacity: done || now ? 1 : 0.4,
                transition: "opacity 240ms var(--ease)",
              }}
            >
              <div
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  border:
                    "1.5px solid " +
                    (done || now ? "var(--coral)" : "var(--hairline)"),
                  background: done
                    ? "var(--coral)"
                    : now
                      ? "rgba(255,90,69,0.2)"
                      : "transparent",
                  position: "relative",
                  flexShrink: 0,
                  marginTop: 4,
                }}
              >
                {now && !done && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 2,
                      borderRadius: "50%",
                      background: "var(--coral)",
                      animation: "pulse 1s var(--ease) infinite",
                    }}
                  />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: 15,
                    color: "var(--ink-1)",
                    fontWeight: 500,
                    letterSpacing: "-0.005em",
                  }}
                >
                  {t.label}
                </div>
                <div style={{ fontSize: 13, color: "var(--ink-3)", marginTop: 2 }}>
                  {t.detail}
                </div>
              </div>
              {done && (
                <span
                  className="mono"
                  style={{ fontSize: 12, color: "var(--ink-3)" }}
                >
                  ✓
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ───── Step 4: Done ──────────────────────────────────────────────────

function StepDone({
  brandName,
  sourceCount,
}: {
  brandName: string;
  sourceCount: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        paddingTop: 36,
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: "50%",
          background: "rgba(255,90,69,0.10)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 28,
        }}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--coral)"
          strokeWidth="2"
        >
          <polyline points="5 12 10 17 19 7" />
        </svg>
      </div>

      <h2
        style={{
          fontSize: 36,
          fontWeight: 500,
          letterSpacing: "-0.028em",
          lineHeight: 1.1,
          margin: "0 0 14px",
          color: "var(--ink-1)",
        }}
      >
        {brandName} is ready
      </h2>
      <p
        className="body"
        style={{ fontSize: 17, maxWidth: 480, marginBottom: 28 }}
      >
        atlas read{" "}
        {sourceCount > 0
          ? `your ${sourceCount} ${sourceCount === 1 ? "source" : "sources"}`
          : "the brand"}{" "}
        and wrote a Codex. You can read it, refine it, or start briefing
        campaigns.
      </p>
    </div>
  );
}

// ───── External trigger ─────────────────────────────────────────────

export function openOnboardFlow() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_EVENT));
}
