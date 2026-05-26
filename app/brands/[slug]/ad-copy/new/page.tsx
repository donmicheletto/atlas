import Link from "next/link";
import { notFound } from "next/navigation";
import { readMeta } from "@/lib/storage";
import { DeckStream } from "@/components/DeckStream";
import { BrandTabsBar } from "@/components/design/BrandTabsBar";

export const dynamic = "force-dynamic";

/**
 * Ad copy streaming entry.
 *
 * Reached from a ConceptCard: /ad-copy/new?from={conceptFile}&n={N}.
 * DeckStream POSTs to /api/brands/[slug]/decks and streams the result
 * in place. On done it routes to /ad-copy/[name].
 *
 * Same page chrome as the sources/new and concepts pages: ghost-back
 * link, mini-label + page title + italic lede header, then the
 * streaming surface rendered by DeckStream itself inside a Card.
 */
export default async function NewAdCopy({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string; n?: string }>;
}) {
  const { slug } = await params;
  const search = await searchParams;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  if (!search.from || !search.n) {
    return (
      <div className="page fade-in" style={{ maxWidth: 980 }}>
        <BackLink slug={slug} brandName={brand.name} />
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
            <span style={{ color: "var(--coral)" }}>·</span> Ad copy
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
            Open this page from a concept to start generating ad copy.
          </p>
        </header>
      </div>
    );
  }

  const conceptN = Number(search.n);
  if (!Number.isInteger(conceptN) || conceptN < 1) {
    return (
      <div className="page fade-in" style={{ maxWidth: 980 }}>
        <BackLink slug={slug} brandName={brand.name} />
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
            <span style={{ color: "var(--coral)" }}>·</span> Ad copy
          </div>
          <h1 className="page-title">{brand.name}</h1>
          <p
            className="ital"
            style={{
              fontSize: 19,
              color: "var(--coral-ink)",
              margin: "10px 0 0",
              maxWidth: 760,
              letterSpacing: "-0.005em",
            }}
          >
            Invalid concept number in the URL.
          </p>
        </header>
      </div>
    );
  }

  return (
    <div className="page fade-in" style={{ maxWidth: 1180 }}>
      <BackLink slug={slug} brandName={brand.name} />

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
          <span style={{ color: "var(--coral)" }}>·</span> Ad copy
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
          Expanding concept {conceptN} into a full ad deck. The result
          saves to disk and opens in the reader.
        </p>
      </header>

      <BrandTabsBar slug={slug} />

      <DeckStream
        slug={slug}
        conceptFile={search.from}
        conceptN={conceptN}
      />
    </div>
  );
}

function BackLink({ slug, brandName }: { slug: string; brandName: string }) {
  return (
    <Link
      href={`/brands/${slug}/ad-copy`}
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
        Back to {brandName} · Ad copy
      </span>
    </Link>
  );
}
