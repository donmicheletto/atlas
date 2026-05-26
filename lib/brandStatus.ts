import { promises as fs } from "node:fs";
import {
  codexMdPath,
  exists,
  rawDir,
  rawPath,
  readJson,
  readMeta,
} from "@/lib/storage";
import type {
  BrandStatus,
  SourceInfo,
  SourceKey,
  SourceStatus,
} from "@/lib/types";

export type BrandCompleteness = "empty" | "partial" | "complete";

export async function getBrandCompleteness(
  slug: string,
): Promise<BrandCompleteness> {
  if (await exists(codexMdPath(slug))) return "complete";
  const dir = rawDir(slug);
  if (!(await exists(dir))) return "empty";
  const entries = await fs.readdir(dir);
  return entries.some((n) => n.endsWith(".json")) ? "partial" : "empty";
}

const SOURCE_FILE: Record<SourceKey, string> = {
  docs: "brand_docs",
  website: "website",
  instagram: "instagram",
  ads: "meta_ads",
};

async function readSourceInfo(
  slug: string,
  key: SourceKey,
): Promise<SourceInfo> {
  const filename = SOURCE_FILE[key];
  const p = rawPath(slug, filename);
  if (!(await exists(p))) {
    return { status: "not_started" satisfies SourceStatus };
  }
  try {
    const data = await readJson<{
      ingestedAt?: string;
      documents?: unknown[];
      posts?: unknown[];
      ads?: unknown[];
    }>(p);
    const count =
      (data.documents?.length ?? 0) +
      (data.posts?.length ?? 0) +
      (data.ads?.length ?? 0);
    const summary =
      count > 0 ? `${count} item${count === 1 ? "" : "s"}` : undefined;
    return {
      status: "done" satisfies SourceStatus,
      ingestedAt: data.ingestedAt,
      summary,
      count,
    };
  } catch {
    return { status: "error" satisfies SourceStatus };
  }
}

export async function buildBrandStatus(
  slug: string,
): Promise<BrandStatus | null> {
  const brand = await readMeta(slug);
  if (!brand) return null;

  const keys: SourceKey[] = ["docs", "website", "instagram", "ads"];
  const sources: Record<SourceKey, SourceInfo> = {
    docs: { status: "not_started" },
    website: { status: "not_started" },
    instagram: { status: "not_started" },
    ads: { status: "not_started" },
  };
  for (const k of keys) {
    sources[k] = await readSourceInfo(slug, k);
  }

  const codexPath = codexMdPath(slug);
  const hasCodex = await exists(codexPath);
  let codexUpdatedAt: string | undefined;
  if (hasCodex) {
    const stat = await fs.stat(codexPath);
    codexUpdatedAt = stat.mtime.toISOString();
  }

  return { brand, sources, hasCodex, codexUpdatedAt };
}
