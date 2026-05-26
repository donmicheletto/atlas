import Link from "next/link";
import { readEnvFile } from "@/lib/envFile";
import { ContourLines } from "@/components/design/ContourLines";
import {
  DiagramAdd,
  DiagramRead,
  DiagramCodex,
  DiagramOutput,
} from "@/components/design/diagrams";
import { SetupStep } from "@/components/design/SetupStep";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: "01",
    title: "Add brand materials",
    desc: "Upload guidelines, decks, transcripts, sites, screenshots — anything that defines a brand.",
    Diagram: DiagramAdd,
  },
  {
    n: "02",
    title: "atlas reads everything",
    desc: "Documents are parsed locally. Nothing leaves your machine without your permission.",
    Diagram: DiagramRead,
  },
  {
    n: "03",
    title: "Codex synthesizes the brand",
    desc: "atlas distills the materials into a working strategic reference — voice, beliefs, refusals.",
    Diagram: DiagramCodex,
  },
  {
    n: "04",
    title: "Generate plans and copy",
    desc: "Brief atlas on a campaign. It writes in the brand's voice — drafts, plans, headlines.",
    Diagram: DiagramOutput,
  },
] as const;

export default async function HomePage() {
  const env = await readEnvFile();
  const hasKey = Boolean(env.ANTHROPIC_API_KEY);

  return (
    <div className="page fade-in">
      {/* ── Hero ── */}
      <div
        style={{ paddingTop: 80, paddingBottom: 72, position: "relative" }}
      >
        <ContourLines />

        <div
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 14,
            letterSpacing: "-0.005em",
            color: "var(--ink-3)",
            fontWeight: 500,
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 36,
            position: "relative",
            zIndex: 2,
          }}
        >
          <span
            style={{
              display: "inline-block",
              width: 24,
              height: 1,
              background: "var(--coral)",
            }}
          />
          A local tool for brand strategists
        </div>

        <h1
          className="hero"
          style={{
            fontSize: "clamp(160px, 22vw, 320px)",
            lineHeight: 0.84,
            letterSpacing: "-0.055em",
            margin: "0 0 36px",
            fontWeight: 500,
            position: "relative",
            zIndex: 2,
          }}
        >
          atlas
        </h1>

        <p
          className="lede ital"
          style={{
            fontSize: 28,
            lineHeight: 1.3,
            color: "var(--ink-2)",
            marginBottom: 56,
            maxWidth: 760,
            letterSpacing: "-0.014em",
            position: "relative",
            zIndex: 2,
          }}
        >
          A working library of brands.
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
            position: "relative",
            zIndex: 2,
          }}
        >
          <Link
            href="/library"
            className="btn coral lg"
            style={{ height: 68, fontSize: 18, padding: "0 36px" }}
          >
            Begin working
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="13,6 19,12 13,18" />
            </svg>
          </Link>

          <a
            href="#how-it-works"
            className="btn lg"
            style={{ height: 68, fontSize: 18, padding: "0 32px" }}
          >
            How atlas works
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <polyline points="6,13 12,19 18,13" />
            </svg>
          </a>
        </div>
      </div>

      {/* ── How it works ── */}
      <div
        id="how-it-works"
        style={{ marginTop: 160, scrollMarginTop: 72 }}
      >
        <div
          className="row"
          style={{
            marginBottom: 28,
            alignItems: "baseline",
            justifyContent: "space-between",
          }}
        >
          <div className="micro">How it works</div>
          <div className="micro" style={{ color: "var(--ink-3)" }}>
            One-time setup · four steps · local-only
          </div>
        </div>

        <SetupStep hasInitialKey={hasKey} />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 20,
          }}
        >
          {STEPS.map(({ n, title, desc, Diagram }) => (
            <article
              key={n}
              className="card"
              style={{ padding: "26px 26px 28px" }}
            >
              <div
                className="diagram-frame"
                style={{ height: 160, marginBottom: 22 }}
              >
                <Diagram />
              </div>
              <div
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--ink-3)",
                  fontWeight: 500,
                  letterSpacing: "-0.005em",
                  marginBottom: 14,
                }}
              >
                Step {n}
              </div>
              <h2
                style={{
                  fontSize: 22,
                  fontWeight: 500,
                  letterSpacing: "-0.018em",
                  lineHeight: 1.15,
                  margin: "0 0 10px",
                  color: "var(--ink-1)",
                }}
              >
                {title}
              </h2>
              <p
                className="body"
                style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}
              >
                {desc}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* ── Quiet bottom line ── */}
      <div
        style={{
          marginTop: 120,
          paddingTop: 28,
          borderTop: "1px solid var(--hairline-soft)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <div
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            fontWeight: 500,
          }}
        >
          atlas runs on your machine. Materials stay where you put them.
        </div>
      </div>
    </div>
  );
}
