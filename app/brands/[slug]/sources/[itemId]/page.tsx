import Link from "next/link";
import { notFound } from "next/navigation";
import { readMeta } from "@/lib/storage";
import { kindLabel, readSourceItem, shortDate } from "@/lib/sources";
import { Card } from "@/components/design/Card";
import { SourceDetailBody } from "@/components/design/SourceDetailBody";
import { BrandTabsBar } from "@/components/design/BrandTabsBar";

export const dynamic = "force-dynamic";

/**
 * Source detail page.
 *
 * The focused view for one bibliography entry. New-design chrome:
 * back link → mono kind/date metadata strip → source title in
 * page-title typography → mono URL/identifier line → extracted
 * intelligence rendered by SourceDetailBody inside a white card.
 */
export default async function SourceDetailPage({
  params,
}: {
  params: Promise<{ slug: string; itemId: string }>;
}) {
  const { slug, itemId } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const item = await readSourceItem(slug, itemId);
  if (!item) notFound();

  return (
    <div className="page fade-in" style={{ maxWidth: 1180 }}>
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

      <header style={{ marginBottom: 32 }}>
        <div
          className="mono"
          style={{
            fontSize: 11,
            color: "var(--ink-3)",
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            fontWeight: 500,
            marginBottom: 18,
          }}
        >
          {kindLabel(item.kind)}
          {item.ingestedAt ? ` · INDEXED ${shortDate(item.ingestedAt)}` : ""}
        </div>
        <h1
          className="page-title"
          style={{
            fontSize: "clamp(40px, 5.5vw, 64px)",
            letterSpacing: "-0.026em",
            lineHeight: 1.05,
          }}
        >
          {item.title}
        </h1>
        {item.sourceRef && item.sourceRef !== item.title && (
          <div
            className="mono"
            style={{
              fontSize: 13,
              color: "var(--ink-3)",
              marginTop: 16,
              wordBreak: "break-all",
              letterSpacing: "-0.005em",
            }}
          >
            {item.sourceRef}
          </div>
        )}
      </header>

      <BrandTabsBar slug={slug} />

      {item.payload ? (
        <Card style={{ padding: "40px 56px 56px", maxWidth: 760, margin: "0 auto" }}>
          <SourceDetailBody data={item.payload} />
        </Card>
      ) : (
        <Card style={{ padding: "40px 56px", maxWidth: 760, margin: "0 auto", textAlign: "center" }}>
          <p
            className="ital"
            style={{
              fontSize: 17,
              lineHeight: 1.5,
              color: "var(--ink-3)",
              margin: 0,
            }}
          >
            No extracted intelligence captured for this source.
          </p>
        </Card>
      )}
    </div>
  );
}
