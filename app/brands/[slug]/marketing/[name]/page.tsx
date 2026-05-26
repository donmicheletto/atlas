import { redirect } from "next/navigation";

/**
 * Legacy /brands/[slug]/marketing/[name] — brief readers live at
 * /brands/[slug]/plan/[name] in the new design. Redirect any direct
 * link or bookmark.
 */
export default async function MarketingBriefRedirect({
  params,
}: {
  params: Promise<{ slug: string; name: string }>;
}) {
  const { slug, name } = await params;
  redirect(`/brands/${slug}/plan/${encodeURIComponent(name)}`);
}
