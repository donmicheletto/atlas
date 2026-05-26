import { redirect } from "next/navigation";

/**
 * Legacy /decks/[name] — deck readers live at /ad-copy/[name] now.
 */
export default async function DeckReaderRedirect({
  params,
}: {
  params: Promise<{ slug: string; name: string }>;
}) {
  const { slug, name } = await params;
  redirect(`/brands/${slug}/ad-copy/${encodeURIComponent(name)}`);
}
