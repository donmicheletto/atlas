import {
  DocumentReader,
  type BriefField,
  type MetaCell,
} from "@/components/design/DocumentReader";

export type PlanKind = "strategic" | "launch";

type Meta = Record<string, string>;

type Props = {
  slug: string;
  brandName: string;
  kind: PlanKind;
  filename: string;
  title: string;
  body: string;
  meta: Meta;
  updatedAt: string;
};

/**
 * PlanView — plan/launch-specific wrapper around DocumentReader.
 *
 * Computes the kind-specific label, lede, metaCells, and briefFields
 * from the parsed frontmatter and forwards everything else to the
 * shared reader layout.
 */
export function PlanView({
  slug,
  brandName,
  kind,
  filename,
  title,
  body,
  meta,
  updatedAt,
}: Props) {
  const kindLabel = kind === "launch" ? "Launch campaign" : "Strategic plan";
  const lede = deriveLede(meta, kind);
  const sectionCount = countSections(body);
  const metaCells = buildMetaCells(meta, kind, updatedAt, sectionCount);
  const briefFields = buildBriefFields(meta, kind);

  return (
    <DocumentReader
      kindLabel={kindLabel}
      slug={slug}
      backHref={`/brands/${slug}/marketing`}
      backLabel={`Back to ${brandName} · Marketing`}
      brandName={brandName}
      title={title}
      lede={lede}
      metaCells={metaCells}
      briefFields={briefFields}
      updatedAt={updatedAt}
      body={body}
      filename={filename}
      footerLine={`Generated from the Codex · ${brandName} · ${kindLabel.toLowerCase()}`}
    />
  );
}

// ───── Helpers ────────────────────────────────────────────────────────

function deriveLede(meta: Meta, kind: PlanKind): string | null {
  if (kind === "strategic") {
    const focus = meta.focus_notes?.trim();
    return focus && focus.length > 0 ? focus : null;
  }
  const launch = meta.what_launching?.trim();
  return launch && launch.length > 0 ? launch : null;
}

function buildMetaCells(
  meta: Meta,
  kind: PlanKind,
  updatedAt: string,
  sectionCount: number,
): MetaCell[] {
  const cells: MetaCell[] = [];
  if (kind === "strategic") {
    const tf = meta.timeframe;
    const tfLabel =
      tf === "year"
        ? "Annual"
        : tf === "6_months"
          ? "6 months"
          : tf === "quarter"
            ? "Quarter"
            : tf ?? "—";
    cells.push({ label: "Timeframe", value: tfLabel });
  } else {
    cells.push({
      label: "Launch date",
      value: meta.launch_date?.trim() || "—",
    });
  }
  cells.push({ label: "Generated", value: formatDateShort(updatedAt) });
  cells.push({ label: "Sections", value: String(sectionCount) });
  cells.push({ label: "Model", value: meta.model ?? "—" });
  return cells;
}

function buildBriefFields(meta: Meta, kind: PlanKind): BriefField[] {
  const out: BriefField[] = [];
  if (kind === "strategic") {
    if (meta.timeframe) {
      const tfLabel =
        meta.timeframe === "year"
          ? "Annual"
          : meta.timeframe === "6_months"
            ? "6 months"
            : "Quarter";
      out.push({ label: "Timeframe", value: tfLabel });
    }
    if (meta.focus_notes?.trim()) {
      out.push({ label: "Focus notes", value: meta.focus_notes });
    }
  } else {
    if (meta.what_launching?.trim()) {
      out.push({ label: "What's launching", value: meta.what_launching });
    }
    if (meta.launch_date?.trim()) {
      out.push({ label: "Launch date", value: meta.launch_date });
    }
  }
  return out;
}

function countSections(markdown: string): number {
  return (markdown.match(/^##\s+/gm) ?? []).length;
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
