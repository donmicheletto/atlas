import Link from "next/link";
import { notFound } from "next/navigation";
import { promises as fs } from "node:fs";
import {
  exists,
  outputPath,
  readMeta,
  readText,
} from "@/lib/storage";
import { parseFrontmatter } from "@/lib/frontmatter";
import { parseConcepts, type Concept } from "@/lib/parseConcepts";
import { Card } from "@/components/design/Card";
import { BrandTabsBar } from "@/components/design/BrandTabsBar";

export const dynamic = "force-dynamic";

function shortDate(iso: string): string {
  return new Date(iso)
    .toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
}

function truncate(text: string, limit: number): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (trimmed.length <= limit) return trimmed;
  return trimmed.slice(0, limit).replace(/[\s,;:.]+$/, "") + "…";
}

export default async function ConceptBatchPage({
  params,
}: {
  params: Promise<{ slug: string; file: string }>;
}) {
  const { slug, file: rawFile } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const name = decodeURIComponent(rawFile);
  const filename = `${name}.md`;
  const filePath = outputPath(slug, filename);
  if (!(await exists(filePath))) notFound();

  const text = await readText(filePath);
  const { meta } = parseFrontmatter(text);
  const concepts = parseConcepts(text);
  if (concepts.length === 0) notFound();

  const stat = await fs.stat(filePath);
  const updatedAt = stat.mtime.toISOString();
  const focus = meta.focus?.trim() ?? "";

  return (
    <div className="page fade-in" style={{ maxWidth: 1180 }}>
      <Link
        href={`/brands/${slug}/concepts`}
        className="btn ghost"
        style={{
          height: 36,
          fontSize: 14,
          padding: "0 0",
          marginBottom: 28,
        }}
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
        <span className="underline" style={{ borderColor: "var(--hairline)" }}>
          Back to {brand.name} · Concepts
        </span>
      </Link>

      <header style={{ marginBottom: 40 }}>
        <div
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            marginBottom: 14,
            fontWeight: 500,
          }}
        >
          <span style={{ color: "var(--coral)" }}>·</span> Concepts ·{" "}
          {shortDate(updatedAt)}
        </div>
        <h1 className="page-title">
          {focus || "Untitled batch"}
        </h1>
        <p
          className="ital"
          style={{
            fontSize: 19,
            color: "var(--ink-2)",
            margin: "10px 0 0",
            maxWidth: 760,
            letterSpacing: "-0.005em",
          }}
        >
          {concepts.length} {concepts.length === 1 ? "concept" : "concepts"}{" "}
          generated from the Codex. Expand any one of them into a full
          ad copy deck.
        </p>
        <div
          className="mono"
          style={{
            fontSize: 11,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            marginTop: 14,
          }}
        >
          {name}
        </div>
      </header>

      <BrandTabsBar slug={slug} />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
        }}
      >
        {concepts.map((c) => (
          <ConceptTile
            key={c.number}
            slug={slug}
            fromFile={name}
            concept={c}
          />
        ))}
      </div>
    </div>
  );
}

function ConceptTile({
  slug,
  fromFile,
  concept,
}: {
  slug: string;
  fromFile: string;
  concept: Concept;
}) {
  const deckHref = `/brands/${slug}/ad-copy/new?from=${encodeURIComponent(fromFile)}&n=${concept.number}`;
  return (
    <Card
      as="article"
      style={{
        padding: "28px 30px 24px",
        minHeight: 240,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        className="mono"
        style={{
          fontSize: 11,
          letterSpacing: "0.04em",
          color: "var(--ink-3)",
          marginBottom: 12,
          textTransform: "uppercase",
          fontWeight: 500,
        }}
      >
        Concept {String(concept.number).padStart(2, "0")}
      </div>
      <h3
        style={{
          fontSize: 24,
          fontWeight: 500,
          letterSpacing: "-0.018em",
          lineHeight: 1.18,
          color: "var(--ink-1)",
          margin: 0,
        }}
      >
        {concept.title}
      </h3>

      {concept.strategicBet && (
        <p
          style={{
            fontSize: 15,
            lineHeight: 1.5,
            color: "var(--ink-2)",
            margin: "14px 0 0",
            letterSpacing: "-0.005em",
          }}
        >
          {truncate(concept.strategicBet, 220)}
        </p>
      )}

      {concept.hook && (
        <div style={{ marginTop: 18 }}>
          <div
            className="mono"
            style={{
              fontSize: 11,
              letterSpacing: "0.04em",
              color: "var(--ink-3)",
              textTransform: "uppercase",
              marginBottom: 6,
              fontWeight: 500,
            }}
          >
            Hook
          </div>
          <p
            className="ital"
            style={{
              fontSize: 15,
              lineHeight: 1.5,
              color: "var(--ink-2)",
              margin: 0,
              letterSpacing: "-0.005em",
            }}
          >
            {truncate(concept.hook, 200)}
          </p>
        </div>
      )}

      <div style={{ flex: 1 }} />

      <div
        style={{
          marginTop: 20,
          paddingTop: 16,
          borderTop: "1px solid var(--hairline-soft)",
        }}
      >
        <Link
          href={deckHref}
          className="mono"
          style={{
            fontSize: 12,
            color: "var(--coral-ink)",
            letterSpacing: "0.04em",
            textDecoration: "none",
            textTransform: "uppercase",
            fontWeight: 500,
          }}
        >
          Expand to ad copy →
        </Link>
      </div>
    </Card>
  );
}
