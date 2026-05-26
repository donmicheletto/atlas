import { redirect } from "next/navigation";

/**
 * Bare /brands/[slug] — redirect to the Sources section. The brand
 * page is no longer a single scrolling document; each section is
 * its own route.
 */
export default async function BrandIndex({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/brands/${slug}/sources`);
}
