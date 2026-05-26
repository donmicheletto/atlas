import { notFound } from "next/navigation";
import { readBrief } from "@/lib/marketing";
import { readMeta } from "@/lib/storage";
import { PlanView } from "@/components/design/PlanView";

export const dynamic = "force-dynamic";

export default async function PlanPage({
  params,
}: {
  params: Promise<{ slug: string; file: string }>;
}) {
  const { slug, file } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const detail = await readBrief(slug, decodeURIComponent(file));
  if (!detail) notFound();

  return (
    <PlanView
      slug={slug}
      brandName={brand.name}
      kind={detail.entry.kind}
      filename={detail.entry.name}
      title={detail.entry.title}
      body={detail.body}
      meta={detail.entry.meta}
      updatedAt={detail.entry.updatedAt}
    />
  );
}
