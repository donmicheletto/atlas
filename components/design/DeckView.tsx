import {
  DocumentReader,
  type BriefField,
  type MetaCell,
} from "@/components/design/DocumentReader";
import type { DeckEntry } from "@/lib/decks";

type Props = {
  slug: string;
  brandName: string;
  entry: DeckEntry;
  body: string;
};

/**
 * DeckView — ad copy deck wrapper around DocumentReader.
 *
 * Title is the concept name; the italic lede shows the first headline
 * variant as a pull-quote. Metadata cells expose the source concept
 * file (when known), the generation date, the section count, and the
 * model.
 */
export function DeckView({ slug, brandName, entry, body }: Props) {
  const sectionCount = (body.match(/^##\s+/gm) ?? []).length;
  const lede = entry.firstHeadline
    ? `“${entry.firstHeadline}”`
    : null;

  const metaCells: MetaCell[] = [
    {
      label: "Concept",
      value: entry.conceptFile ?? entry.conceptTitle,
    },
    { label: "Generated", value: formatDateShort(entry.updatedAt) },
    { label: "Sections", value: String(sectionCount) },
    { label: "Model", value: entry.meta.model ?? "—" },
  ];

  const briefFields: BriefField[] = [];
  if (entry.conceptFile) {
    briefFields.push({ label: "Source concept", value: entry.conceptFile });
  }
  if (entry.dateLine) {
    briefFields.push({ label: "Generated", value: entry.dateLine });
  }

  return (
    <DocumentReader
      kindLabel="Ad copy"
      slug={slug}
      backHref={`/brands/${slug}/ad-copy`}
      backLabel={`Back to ${brandName} · Ad copy`}
      brandName={brandName}
      title={entry.conceptTitle}
      lede={lede}
      metaCells={metaCells}
      briefFields={briefFields}
      updatedAt={entry.updatedAt}
      body={body}
      filename={entry.name}
      footerLine={`Generated from the Codex · ${brandName} · ad copy`}
    />
  );
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
