import Link from "next/link";
import { notFound } from "next/navigation";
import { codexMdPath, exists, readMeta } from "@/lib/storage";
import { Button } from "@/components/design/Button";
import { Card } from "@/components/design/Card";
import { ConceptsForm } from "@/components/design/ConceptsForm";
import { BrandTabsBar } from "@/components/design/BrandTabsBar";

export const dynamic = "force-dynamic";

export default async function NewConceptsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const codexExists = await exists(codexMdPath(slug));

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

      <header style={{ marginBottom: 36 }}>
        <div
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            marginBottom: 14,
            fontWeight: 500,
          }}
        >
          <span style={{ color: "var(--coral)" }}>·</span> Concepts
        </div>
        <h1 className="page-title">{brand.name}</h1>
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
          Generate a fresh batch of ad concepts from the Codex. Pick one
          afterward to expand into an ad copy deck.
        </p>
      </header>

      <BrandTabsBar slug={slug} />

      {codexExists ? (
        <ConceptsForm slug={slug} />
      ) : (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            padding: "60px 0",
          }}
        >
          <Card
            style={{
              padding: "48px 56px",
              textAlign: "center",
              maxWidth: 560,
            }}
          >
            <h2 className="section" style={{ marginBottom: 12 }}>
              Build the Codex first
            </h2>
            <p className="body" style={{ marginBottom: 28 }}>
              Concepts are generated from the Codex. Build it on the Codex
              tab, then return here.
            </p>
            <Link
              href={`/brands/${slug}/codex`}
              style={{ textDecoration: "none" }}
            >
              <Button variant="coral">Go to the Codex</Button>
            </Link>
          </Card>
        </div>
      )}
    </div>
  );
}
