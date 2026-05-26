import { promises as fs } from "node:fs";
import { notFound } from "next/navigation";
import {
  codexMdPath,
  exists,
  readMeta,
  readText,
} from "@/lib/storage";
import { readCodexState } from "@/lib/codex";
import { listSourceItems } from "@/lib/sources";
import { BrandHeader } from "@/components/design/BrandHeader";
import { CodexView } from "@/components/design/CodexView";

export const dynamic = "force-dynamic";

export default async function CodexPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) notFound();

  const [markdown, updatedAt, positioning, sourceCount] = await Promise.all([
    readCodexMarkdown(slug),
    readCodexMtime(slug),
    readPositioning(slug),
    countSources(slug),
  ]);

  return (
    <div
      className="page fade-in"
      style={{ maxWidth: 1180 }}
    >
      <BrandHeader slug={slug} />

      <CodexView
        slug={slug}
        brandName={brand.name}
        positioning={positioning}
        initialMarkdown={markdown}
        initialUpdatedAt={updatedAt}
        sourceCount={sourceCount}
      />
    </div>
  );
}

// ───── Data loading ───────────────────────────────────────────────────

async function readCodexMarkdown(slug: string): Promise<string | null> {
  const p = codexMdPath(slug);
  if (!(await exists(p))) return null;
  try {
    return await readText(p);
  } catch {
    return null;
  }
}

async function readCodexMtime(slug: string): Promise<string | null> {
  const p = codexMdPath(slug);
  if (!(await exists(p))) return null;
  try {
    const stat = await fs.stat(p);
    return stat.mtime.toISOString();
  } catch {
    return null;
  }
}

async function readPositioning(slug: string): Promise<string | null> {
  const { positioning } = await readCodexState(slug);
  return positioning;
}

async function countSources(slug: string): Promise<number> {
  const items = await listSourceItems(slug);
  return items.length;
}
