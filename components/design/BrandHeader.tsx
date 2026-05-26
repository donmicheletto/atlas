import Link from "next/link";
import { readMeta } from "@/lib/storage";
import { readCodexState } from "@/lib/codex";
import { BrandTabsBar } from "@/components/design/BrandTabsBar";

export type { BrandTab } from "@/components/design/BrandTabsBar";

/**
 * BrandHeader — shared chrome across the brand tab landing pages.
 *
 * Renders the "Library / {name}" breadcrumb, the 56px brand title, the
 * italic positioning line, and finally the sticky BrandTabsBar — all
 * as direct children of the parent (.page). NOTE: returns a fragment,
 * not a wrapping <div>. Wrapping these in a <div> previously made that
 * <div> the sticky bar's containing block, and because the bar was
 * its last child, the containing block had zero slide room and sticky
 * silently failed on long pages (see commit fa6ab04's follow-up). The
 * fragment lets the bar's containing block become .page, which has
 * the full page content below it and therefore plenty of room to slide
 * against. The active tab is derived inside BrandTabsBar from the
 * current pathname; this component takes no `active` prop.
 */
export async function BrandHeader({ slug }: { slug: string }) {
  const brand = await readMeta(slug);
  if (!brand) return null;

  const codex = await readCodexState(slug);
  const subtitle = subtitleFromCodex(codex);
  const subtitleIsMuted = !codex.positioning;

  return (
    <>
      <div
        style={{
          fontSize: 13,
          color: "var(--ink-3)",
          letterSpacing: "-0.005em",
          marginBottom: 18,
          fontWeight: 500,
        }}
      >
        <Link
          href="/library"
          style={{ color: "inherit", textDecoration: "none" }}
        >
          Library
        </Link>
        {" / "}
        {brand.name}
      </div>

      <h1
        className="page-title"
        style={{ fontSize: 56, marginBottom: 8, letterSpacing: "-0.026em" }}
      >
        {brand.name}
      </h1>

      <p
        className="ital"
        style={{
          fontSize: 19,
          color: subtitleIsMuted ? "var(--ink-3)" : "var(--ink-2)",
          margin: "6px 0 36px",
          maxWidth: 760,
          letterSpacing: "-0.005em",
        }}
      >
        {subtitle}
      </p>

      <BrandTabsBar slug={slug} />
    </>
  );
}

function subtitleFromCodex(codex: {
  exists: boolean;
  positioning: string | null;
  updatedAt: string | null;
}): string {
  if (codex.positioning) return codex.positioning;
  if (codex.exists) {
    if (codex.updatedAt) {
      return `Codex synthesized ${shortDate(codex.updatedAt)}.`;
    }
    return "Codex built.";
  }
  return "Codex not yet built.";
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
