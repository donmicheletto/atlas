"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import GithubSlugger from "github-slugger";
import { CodexBody } from "@/components/design/CodexBody";
import { Card } from "@/components/design/Card";
import { Button } from "@/components/design/Button";
import { BrandTabsBar } from "@/components/design/BrandTabsBar";

export type MetaCell = { label: string; value: string };
export type BriefField = { label: string; value: string };

export type DocumentReaderProps = {
  /** "Strategic plan" / "Launch campaign" / "Ad copy" — the coral-dot
   *  label in the top strip and the kind chip in the document card. */
  kindLabel: string;
  /** Brand slug — used by the sticky BrandTabsBar between the top strip
   *  and the three-column body. */
  slug: string;
  /** href + label for the back link in the top strip. */
  backHref: string;
  backLabel: string;
  /** Brand name shown as the secondary chip in the document card and in
   *  the sticky BrandTabsBar breadcrumb. */
  brandName: string;
  /** The big editorial title. */
  title: string;
  /** Optional italic 19px lede directly under the title. */
  lede: string | null;
  /** Four-cell metadata strip under the lede. */
  metaCells: MetaCell[];
  /** Right-rail "Brief" fields. */
  briefFields: BriefField[];
  /** ISO timestamp displayed in the top strip ("Just now" / "Mar 18, 2026"). */
  updatedAt: string;
  /** Markdown body — rendered with CodexBody. */
  body: string;
  /** Filename (no extension) used for the Export .md download. */
  filename: string;
  /** Optional override for the export anchor and footer line — usually
   *  "Generated from the Codex · {brand}". */
  footerLine?: string;
};

/**
 * DocumentReader — the long-form reading layout used by both PlanPage
 * and the ad copy deck reader.
 *
 * Three columns: contents rail (parsed from ## headings) on the left,
 * document card in the center (kind / brand chip → 44px title → italic
 * lede → 4-cell metadata strip → markdown body → copy/export footer),
 * reading-progress rail on the right. The host page passes in the
 * kind-specific labels and cell data; layout, scroll tracking, and the
 * markdown rendering are owned here.
 */
export function DocumentReader({
  kindLabel,
  slug,
  backHref,
  backLabel,
  brandName,
  title,
  lede,
  metaCells,
  briefFields,
  updatedAt,
  body,
  filename,
  footerLine,
}: DocumentReaderProps) {
  const sections = useMemo(() => extractSections(body), [body]);
  const wordCount = useMemo(() => countWords(body), [body]);
  const minutes = Math.max(1, Math.ceil(wordCount / 220));

  const [scrollPct, setScrollPct] = useState(0);
  useEffect(() => {
    function onScroll() {
      const el = document.scrollingElement ?? document.documentElement;
      const h = el.scrollHeight - el.clientHeight;
      setScrollPct(h > 0 ? Math.min(1, el.scrollTop / h) : 0);
    }
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div style={{ maxWidth: 1240, margin: "0 auto", padding: "56px 64px 96px" }}>
      <TopStrip
        backHref={backHref}
        backLabel={backLabel}
        kindLabel={kindLabel}
        wordCount={wordCount}
        minutes={minutes}
        updatedAt={updatedAt}
      />

      <BrandTabsBar slug={slug} />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "220px 1fr 220px",
          gap: 48,
          alignItems: "start",
        }}
      >
        <ContentsRail sections={sections} />

        <Card as="article" style={{ padding: "56px 72px 72px", minWidth: 0 }}>
          <header style={{ marginBottom: 48 }}>
            <div
              style={{
                fontSize: 14,
                color: "var(--ink-3)",
                fontWeight: 500,
                marginBottom: 14,
                letterSpacing: "-0.005em",
              }}
            >
              {brandName} · {kindLabel}
            </div>
            <h1
              style={{
                fontSize: 44,
                fontWeight: 500,
                letterSpacing: "-0.028em",
                lineHeight: 1.05,
                margin: "0 0 22px",
                maxWidth: 640,
                color: "var(--ink-1)",
              }}
            >
              {title}
            </h1>
            {lede && (
              <p
                className="ital"
                style={{
                  fontSize: 19,
                  color: "var(--ink-2)",
                  margin: 0,
                  lineHeight: 1.5,
                  maxWidth: 620,
                  letterSpacing: "-0.008em",
                }}
              >
                {lede}
              </p>
            )}

            {metaCells.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${Math.min(metaCells.length, 4)}, 1fr)`,
                  marginTop: 36,
                  paddingTop: 22,
                  borderTop: "1px solid var(--hairline-soft)",
                  gap: 24,
                }}
              >
                {metaCells.map((m) => (
                  <div key={m.label}>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--ink-3)",
                        fontWeight: 500,
                        marginBottom: 4,
                        letterSpacing: "-0.005em",
                      }}
                    >
                      {m.label}
                    </div>
                    <div
                      style={{
                        fontSize: 15,
                        color: "var(--ink-1)",
                        letterSpacing: "-0.008em",
                        lineHeight: 1.35,
                      }}
                    >
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </header>

          <div style={{ maxWidth: 680 }}>
            <CodexBody markdown={body} />
          </div>

          <FooterActions body={body} filename={filename} />
        </Card>

        <ReadingRail
          scrollPct={scrollPct}
          briefFields={briefFields}
          minutes={minutes}
          wordCount={wordCount}
        />
      </div>

      {footerLine && (
        <div
          className="mono"
          style={{
            marginTop: 64,
            paddingTop: 28,
            borderTop: "1px solid var(--hairline-soft)",
            display: "flex",
            justifyContent: "space-between",
            fontSize: 11,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
          }}
        >
          <span>{footerLine}</span>
          <Link
            href={backHref}
            style={{ color: "inherit", textDecoration: "underline" }}
          >
            ← {backLabel}
          </Link>
        </div>
      )}
    </div>
  );
}

// ───── Subviews ───────────────────────────────────────────────────────

function TopStrip({
  backHref,
  backLabel,
  kindLabel,
  wordCount,
  minutes,
  updatedAt,
}: {
  backHref: string;
  backLabel: string;
  kindLabel: string;
  wordCount: number;
  minutes: number;
  updatedAt: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 40,
        gap: 24,
        flexWrap: "wrap",
      }}
    >
      <Link
        href={backHref}
        className="btn ghost"
        style={{ height: 36, fontSize: 14, padding: "0 0" }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          style={{ marginRight: 8 }}
        >
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="11,6 5,12 11,18" />
        </svg>
        <span className="underline">{backLabel}</span>
      </Link>
      <div
        style={{
          fontSize: 13,
          color: "var(--ink-3)",
          display: "flex",
          gap: 18,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <span>
          <span style={{ color: "var(--coral)" }}>·</span> {kindLabel}
        </span>
        <span className="mono" style={{ fontSize: 11 }}>
          {formatRelative(updatedAt)} · ~{minutes} min read ·{" "}
          {wordCount.toLocaleString()} words
        </span>
      </div>
    </div>
  );
}

function ContentsRail({ sections }: { sections: Section[] }) {
  if (sections.length === 0) return <div />;
  return (
    <aside style={{ position: "sticky", top: 88 }}>
      <div
        style={{
          fontSize: 13,
          color: "var(--ink-3)",
          fontWeight: 500,
          marginBottom: 16,
          letterSpacing: "-0.005em",
        }}
      >
        Contents
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {sections.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            style={{
              fontSize: 14,
              color: "var(--ink-2)",
              padding: "6px 0 6px 10px",
              textDecoration: "none",
              letterSpacing: "-0.008em",
              borderLeft: "2px solid var(--hairline)",
              transition: "color 160ms var(--ease)",
            }}
          >
            {sec.title}
          </a>
        ))}
      </div>
    </aside>
  );
}

function ReadingRail({
  scrollPct,
  briefFields,
  minutes,
  wordCount,
}: {
  scrollPct: number;
  briefFields: BriefField[];
  minutes: number;
  wordCount: number;
}) {
  return (
    <aside style={{ position: "sticky", top: 88 }}>
      <div
        style={{
          fontSize: 13,
          color: "var(--ink-3)",
          fontWeight: 500,
          marginBottom: 16,
          letterSpacing: "-0.005em",
        }}
      >
        Reading
      </div>
      <div
        style={{
          height: 4,
          width: "100%",
          background: "var(--hairline-soft)",
          borderRadius: 2,
          overflow: "hidden",
          marginBottom: 12,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${scrollPct * 100}%`,
            background: "var(--ink-1)",
            borderRadius: 2,
            transition: "width 80ms linear",
          }}
        />
      </div>
      <div
        className="mono"
        style={{ fontSize: 11, color: "var(--ink-3)", marginBottom: 28 }}
      >
        {Math.round(scrollPct * 100)}% · {minutes} min ·{" "}
        {wordCount.toLocaleString()} words
      </div>

      {briefFields.length > 0 && (
        <>
          <div
            style={{
              fontSize: 13,
              color: "var(--ink-3)",
              fontWeight: 500,
              marginBottom: 12,
              letterSpacing: "-0.005em",
            }}
          >
            Brief
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {briefFields.map((b) => (
              <div key={b.label}>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--ink-3)",
                    marginBottom: 2,
                    letterSpacing: "-0.005em",
                  }}
                >
                  {b.label}
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: "var(--ink-1)",
                    letterSpacing: "-0.008em",
                    lineHeight: 1.4,
                  }}
                >
                  {b.value}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}

function FooterActions({
  body,
  filename,
}: {
  body: string;
  filename: string;
}) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyState("idle"), 1600);
  }

  function exportMarkdown() {
    const blob = new Blob([body], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div
      style={{
        marginTop: 64,
        paddingTop: 32,
        borderTop: "1px solid var(--hairline-soft)",
        display: "flex",
        justifyContent: "flex-end",
        gap: 10,
        flexWrap: "wrap",
      }}
    >
      <Button
        onClick={copy}
        style={{ height: 44, fontSize: 14, padding: "0 18px" }}
      >
        {copyState === "copied"
          ? "Copied"
          : copyState === "error"
            ? "Copy failed"
            : "Copy markdown"}
      </Button>
      <Button
        onClick={exportMarkdown}
        style={{ height: 44, fontSize: 14, padding: "0 18px" }}
      >
        Export .md
      </Button>
    </div>
  );
}

// ───── Helpers ────────────────────────────────────────────────────────

type Section = { id: string; title: string };

function extractSections(markdown: string): Section[] {
  // Use the same slugger that rehype-slug uses (inside CodexBody),
  // including duplicate handling, so the rail's hrefs and the
  // rendered <h2 id> values are guaranteed to match.
  const slugger = new GithubSlugger();
  const sections: Section[] = [];
  const lines = markdown.split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (!m) continue;
    const heading = m[1];
    const id = slugger.slug(heading);
    sections.push({ id, title: heading });
  }
  return sections;
}

function countWords(markdown: string): number {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/[#*_>]/g, " ")
    .replace(/\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!stripped) return 0;
  return stripped.split(" ").length;
}

function formatRelative(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  if (diff < hour) return "Just now";
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
