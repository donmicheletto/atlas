import { notFound } from "next/navigation";
import { readMeta } from "@/lib/storage";
import { readDeck } from "@/lib/decks";
import { DeckView } from "@/components/design/DeckView";

export const dynamic = "force-dynamic";

export default async function DeckReader({
  params,
}: {
  params: Promise<{ slug: string; name: string }>;
}) {
  const { slug, name } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const detail = await readDeck(slug, decodeURIComponent(name));
  if (!detail) notFound();

  return (
    <DeckView
      slug={slug}
      brandName={brand.name}
      entry={detail.entry}
      body={detail.body}
    />
  );
}
