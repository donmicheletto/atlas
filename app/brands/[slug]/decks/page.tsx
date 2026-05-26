import { redirect } from "next/navigation";

/**
 * Legacy /decks index. Ad copy lives at /ad-copy now.
 *
 * Preserves the streaming flow: /decks?from=&n= → /ad-copy/new?from=&n=
 */
export default async function DecksIndex({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string; n?: string; file?: string }>;
}) {
  const { slug } = await params;
  const search = await searchParams;

  if (search.file) {
    const name = search.file.replace(/\.md$/, "");
    redirect(`/brands/${slug}/ad-copy/${encodeURIComponent(name)}`);
  }

  if (search.from && search.n) {
    const qs = new URLSearchParams({ from: search.from, n: search.n });
    redirect(`/brands/${slug}/ad-copy/new?${qs.toString()}`);
  }

  redirect(`/brands/${slug}/ad-copy`);
}
