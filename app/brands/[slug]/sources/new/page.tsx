import Link from "next/link";
import { notFound } from "next/navigation";
import { readMeta } from "@/lib/storage";
import { AddSourcesStandalone } from "@/components/design/AddSourcesStandalone";
import { BrandTabsBar } from "@/components/design/BrandTabsBar";

export const dynamic = "force-dynamic";

/**
 * Add a source — standalone page.
 *
 * Reached from the "+ Add source" affordance on /sources, or from the
 * three-bucket buttons in the OnboardFlow modal (which deep-link to
 * #docs / #website / #instagram). Same AddSources panel as the modal's
 * Step 2; the wrapper differs only in chrome — a page title and a
 * "Back to {brand} · Sources" + "Done" footer instead of the modal
 * step dots and Build-the-Codex CTA.
 */
export default async function AddSourcePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  return (
    <div className="page fade-in" style={{ maxWidth: 980 }}>
      <Link
        href={`/brands/${slug}/sources`}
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
          Back to {brand.name} · Sources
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
          <span style={{ color: "var(--coral)" }}>·</span> Add a source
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
          Anything that defines how the brand looks, talks, or thinks.
          atlas will extract the signals you can act on.
        </p>
      </header>

      <BrandTabsBar slug={slug} />

      <AddSourcesStandalone slug={slug} brandName={brand.name} />
    </div>
  );
}
