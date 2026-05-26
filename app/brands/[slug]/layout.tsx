import { notFound } from "next/navigation";
import { readMeta } from "@/lib/storage";

/**
 * Brand layout — minimal slug guard.
 *
 * Validates that the brand exists on disk and otherwise just passes
 * the rendered child through. There is no longer a persistent rail
 * here; the BrandHeader (mounted per page in Phase B) handles the
 * four-tab nav at the top of each brand sub-page.
 */
export default async function BrandLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  return <>{children}</>;
}
