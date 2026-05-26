import Link from "next/link";
import { notFound } from "next/navigation";
import { readMeta } from "@/lib/storage";
import { listDecks, type DeckEntry } from "@/lib/decks";
import { BrandHeader } from "@/components/design/BrandHeader";
import { Button } from "@/components/design/Button";
import { Card } from "@/components/design/Card";

export const dynamic = "force-dynamic";

export default async function AdCopyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const decks = await listDecks(slug);

  return (
    <div className="page fade-in" style={{ maxWidth: 1180 }}>
      <BrandHeader slug={slug} />

      <div
        className="row"
        style={{
          alignItems: "baseline",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <div className="micro">
          {decks.length === 0
            ? "Archive · no concepts yet"
            : `Archive · ${decks.length} ${decks.length === 1 ? "concept" : "concepts"}`}
        </div>
        <Link
          href={`/brands/${slug}/concepts/new`}
          style={{ textDecoration: "none" }}
        >
          <Button
            variant="coral"
            style={{ height: 48, fontSize: 15, padding: "0 22px" }}
          >
            Generate new ad copy
          </Button>
        </Link>
      </div>

      {decks.length === 0 ? <EmptyState slug={slug} /> : <Grid slug={slug} decks={decks} />}
    </div>
  );
}

// ───── Grid ──────────────────────────────────────────────────────────

function Grid({ slug, decks }: { slug: string; decks: DeckEntry[] }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 20,
      }}
    >
      {decks.map((deck, i) => (
        <PullQuoteCard key={deck.name} slug={slug} deck={deck} index={i} />
      ))}
    </div>
  );
}

function PullQuoteCard({
  slug,
  deck,
  index,
}: {
  slug: string;
  deck: DeckEntry;
  index: number;
}) {
  return (
    <Link
      href={`/brands/${slug}/ad-copy/${deck.name}`}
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
          {String(index + 1).padStart(2, "0")} · {deck.dateLine}
        </div>
        <h3
          style={{
            fontSize: 26,
            fontWeight: 500,
            letterSpacing: "-0.02em",
            lineHeight: 1.22,
            color: "var(--ink-1)",
            margin: 0,
          }}
        >
          {deck.conceptTitle}
        </h3>
        {deck.firstHeadline && (
          <p
            className="ital"
            style={{
              marginTop: 14,
              fontSize: 16,
              lineHeight: 1.45,
              color: "var(--ink-2)",
              letterSpacing: "-0.005em",
              flex: 1,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            “{deck.firstHeadline}”
          </p>
        )}
        {deck.conceptFile && (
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
            from {deck.conceptFile.replace(/\.md$/, "")}
          </div>
        )}
      </Card>
    </Link>
  );
}

// ───── Empty state ──────────────────────────────────────────────────

function EmptyState({ slug }: { slug: string }) {
  return (
    <div
      style={{ display: "flex", justifyContent: "center", padding: "80px 0" }}
    >
      <Card style={{ padding: "56px 64px", textAlign: "center", maxWidth: 560 }}>
        <h2 className="section" style={{ marginBottom: 12 }}>
          No ad copy yet
        </h2>
        <p className="body" style={{ marginBottom: 28 }}>
          Generate concepts from the Codex, then expand the strongest
          ones into a deck. Finished decks live here as pull quotes.
        </p>
        <Link
          href={`/brands/${slug}/concepts/new`}
          style={{ textDecoration: "none" }}
        >
          <Button variant="coral">Generate new ad copy</Button>
        </Link>
      </Card>
    </div>
  );
}

