import Link from "next/link";
import { notFound } from "next/navigation";
import { readMeta } from "@/lib/storage";
import { listBriefs, type BriefEntry } from "@/lib/marketing";
import { BrandHeader } from "@/components/design/BrandHeader";
import { MarketingForms } from "@/components/design/MarketingForms";

export const dynamic = "force-dynamic";

export default async function MarketingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const briefs = await listBriefs(slug);

  return (
    <div className="page fade-in" style={{ maxWidth: 1180 }}>
      <BrandHeader slug={slug} />

      <MarketingForms slug={slug} />

      <PastBriefs slug={slug} briefs={briefs} />
    </div>
  );
}

// ───── Past briefs list ──────────────────────────────────────────────

function PastBriefs({ slug, briefs }: { slug: string; briefs: BriefEntry[] }) {
  return (
    <div style={{ marginTop: 56 }}>
      <div className="micro" style={{ marginBottom: 16 }}>
        Past briefs · {briefs.length}
      </div>
      {briefs.length === 0 ? (
        <div
          className="card"
          style={{
            padding: "40px 28px",
            textAlign: "center",
            color: "var(--ink-3)",
          }}
        >
          <p
            className="ital"
            style={{ fontSize: 16, margin: 0, lineHeight: 1.5 }}
          >
            No briefs written yet. The first plan or campaign you
            generate will live here.
          </p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          {briefs.map((b, i) => (
            <BriefRow
              key={b.name}
              slug={slug}
              brief={b}
              isFirst={i === 0}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BriefRow({
  slug,
  brief,
  isFirst,
}: {
  slug: string;
  brief: BriefEntry;
  isFirst: boolean;
}) {
  const kindLabel =
    brief.kind === "launch" ? "Launch campaign" : "Strategic plan";
  const kindColor =
    brief.kind === "launch" ? "var(--coral-ink)" : "var(--ink-3)";
  return (
    <Link
      href={`/brands/${slug}/plan/${brief.name}`}
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
    >
      <div
        className="row"
        style={{
          padding: "18px 28px",
          borderTop: isFirst ? "none" : "1px solid var(--hairline-soft)",
          alignItems: "center",
          gap: 24,
          cursor: "pointer",
          transition: "background 160ms var(--ease)",
        }}
      >
        <span
          className="mono"
          style={{
            fontSize: 10,
            letterSpacing: "0.05em",
            color: kindColor,
            minWidth: 130,
            textTransform: "uppercase",
            fontWeight: 500,
          }}
        >
          {kindLabel}
        </span>
        <span
          style={{
            fontSize: 17,
            color: "var(--ink-1)",
            letterSpacing: "-0.012em",
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {brief.title}
        </span>
        <span
          className="mono"
          style={{
            fontSize: 11,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            minWidth: 200,
            textAlign: "right",
          }}
        >
          {brief.dateLine}
        </span>
      </div>
    </Link>
  );
}
