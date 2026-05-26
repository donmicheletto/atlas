import Link from "next/link";
import { notFound } from "next/navigation";
import { promises as fs } from "node:fs";
import {
  codexMdPath,
  exists,
  outputPath,
  outputsDir,
  readMeta,
  readText,
} from "@/lib/storage";
import { parseFrontmatter } from "@/lib/frontmatter";
import { hasAnyConcept, parseConcepts } from "@/lib/parseConcepts";
import { BrandHeader } from "@/components/design/BrandHeader";
import { Button } from "@/components/design/Button";
import { Card } from "@/components/design/Card";

export const dynamic = "force-dynamic";

type ConceptBatch = {
  name: string;
  filename: string;
  updatedAt: string;
  focus: string;
  count: number;
};

async function listConceptBatches(slug: string): Promise<ConceptBatch[]> {
  const dir = outputsDir(slug);
  if (!(await exists(dir))) return [];
  const names = (await fs.readdir(dir)).filter(
    (n) =>
      n.endsWith(".md") &&
      !n.includes("-deck") &&
      !/-strategic-plan(?:-\d+)?\.md$/.test(n) &&
      !/^launch-.+-campaign(?:-\d+)?\.md$/.test(n),
  );
  const entries: ConceptBatch[] = [];
  for (const filename of names) {
    const filePath = outputPath(slug, filename);
    const stat = await fs.stat(filePath);
    const text = await readText(filePath);
    if (!hasAnyConcept(text)) continue;
    const { meta } = parseFrontmatter(text);
    const concepts = parseConcepts(text);
    const fromMeta = Number(meta.count);
    entries.push({
      name: filename.replace(/\.md$/, ""),
      filename,
      updatedAt: stat.mtime.toISOString(),
      focus: meta.focus ?? "",
      count: Number.isFinite(fromMeta) && fromMeta > 0 ? fromMeta : concepts.length,
    });
  }
  entries.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return entries;
}

function monthYear(iso: string): string {
  return new Date(iso)
    .toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
}

export default async function ConceptsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const codexExists = await exists(codexMdPath(slug));
  const batches = await listConceptBatches(slug);

  return (
    <div className="page fade-in" style={{ maxWidth: 1180 }}>
      <BrandHeader slug={slug} />

      {!codexExists ? (
        <NoCodexState slug={slug} />
      ) : (
        <>
          <div
            className="row"
            style={{
              alignItems: "baseline",
              justifyContent: "space-between",
              marginBottom: 24,
            }}
          >
            <div className="micro">
              {batches.length === 0
                ? "Archive · no batches yet"
                : `Archive · ${batches.length} ${batches.length === 1 ? "batch" : "batches"}`}
            </div>
            <Link
              href={`/brands/${slug}/concepts/new`}
              style={{ textDecoration: "none" }}
            >
              <Button
                variant="coral"
                style={{ height: 48, fontSize: 15, padding: "0 22px" }}
              >
                Generate concepts
              </Button>
            </Link>
          </div>

          {batches.length === 0 ? (
            <EmptyState slug={slug} />
          ) : (
            <Grid slug={slug} batches={batches} />
          )}
        </>
      )}
    </div>
  );
}

// ───── Grid ──────────────────────────────────────────────────────────

function Grid({ slug, batches }: { slug: string; batches: ConceptBatch[] }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 20,
      }}
    >
      {batches.map((batch, i) => (
        <BatchCard key={batch.name} slug={slug} batch={batch} index={i} />
      ))}
    </div>
  );
}

function BatchCard({
  slug,
  batch,
  index,
}: {
  slug: string;
  batch: ConceptBatch;
  index: number;
}) {
  return (
    <Link
      href={`/brands/${slug}/concepts/${encodeURIComponent(batch.name)}`}
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
    >
      <Card
        as="article"
        hoverable
        style={{
          padding: "34px 36px 28px",
          minHeight: 240,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          className="mono"
          style={{
            fontSize: 12,
            color: "var(--ink-3)",
            letterSpacing: "0.02em",
            marginBottom: 18,
            fontWeight: 500,
            textTransform: "uppercase",
          }}
        >
          {String(index + 1).padStart(2, "0")} · {monthYear(batch.updatedAt)}
        </div>
        <h3
          style={{
            fontSize: 24,
            fontWeight: 500,
            letterSpacing: "-0.018em",
            lineHeight: 1.22,
            color: "var(--ink-1)",
            margin: 0,
          }}
        >
          {batch.focus ? batch.focus : "Untitled batch"}
        </h3>
        <div
          className="mono"
          style={{
            marginTop: 18,
            fontSize: 12,
            color: "var(--ink-2)",
            letterSpacing: "0.02em",
            textTransform: "uppercase",
            fontWeight: 500,
            flex: 1,
          }}
        >
          {batch.count} {batch.count === 1 ? "concept" : "concepts"}
        </div>
        <div
          className="mono"
          style={{
            marginTop: 24,
            paddingTop: 16,
            borderTop: "1px solid var(--hairline-soft)",
            fontSize: 11,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {batch.name}
        </div>
      </Card>
    </Link>
  );
}

// ───── Empty + no-codex states ───────────────────────────────────────

function EmptyState({ slug }: { slug: string }) {
  return (
    <div
      style={{ display: "flex", justifyContent: "center", padding: "80px 0" }}
    >
      <Card style={{ padding: "56px 64px", textAlign: "center", maxWidth: 560 }}>
        <h2 className="section" style={{ marginBottom: 12 }}>
          No concepts yet
        </h2>
        <p className="body" style={{ marginBottom: 28 }}>
          Generate a batch of ad concepts from the Codex. Each batch is a
          starting point for ad copy decks.
        </p>
        <Link
          href={`/brands/${slug}/concepts/new`}
          style={{ textDecoration: "none" }}
        >
          <Button variant="coral">Generate concepts</Button>
        </Link>
      </Card>
    </div>
  );
}

function NoCodexState({ slug }: { slug: string }) {
  return (
    <div
      style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}
    >
      <Card style={{ padding: "48px 56px", textAlign: "center", maxWidth: 560 }}>
        <h2 className="section" style={{ marginBottom: 12 }}>
          Build the Codex first
        </h2>
        <p className="body" style={{ marginBottom: 28 }}>
          Concepts are generated from the Codex. Build it on the Codex
          tab, then return here.
        </p>
        <Link href={`/brands/${slug}/codex`} style={{ textDecoration: "none" }}>
          <Button variant="coral">Go to the Codex</Button>
        </Link>
      </Card>
    </div>
  );
}
