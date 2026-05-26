import { exists, rawPath, readJson } from "@/lib/storage";
import type { SourceKey } from "@/lib/types";

/**
 * Bibliography model for the publication's Section I.
 *
 * Each individual ingested item (one PDF, one IG post, one Meta ad,
 * the single website crawl) becomes one SourceItem. The publication
 * lists them in arrival order with a synthetic 01/02/03 numbering;
 * the detail page (/brands/[slug]/sources/[itemId]) renders the
 * `payload` as long-form extracted intelligence.
 *
 * itemId encoding:
 *   docs/instagram/ads channels    →  "{channel}-{index}"
 *   website (single)               →  "website"
 *
 * The encoding is stable as long as the channel's array order is
 * preserved across ingestions, which the current ingest pipelines
 * do (they append).
 */

export type SourceKind =
  | "pdf"
  | "image"
  | "website"
  | "instagram_post"
  | "instagram_story"
  | "instagram_reel"
  | "instagram_carousel"
  | "ad";

export type SourceItem = {
  itemId: string;
  channel: SourceKey;
  kind: SourceKind;
  title: string;
  /** Extra metadata to show in the small-caps line, e.g. hostname. */
  subtitle?: string;
  /** ISO date — the channel's ingestedAt; all items in a channel share it. */
  ingestedAt?: string;
  /** Original source filename or URL. */
  sourceRef?: string;
  /** The extracted-intelligence object the detail page renders. */
  payload?: unknown;
};

// ─── Helpers ────────────────────────────────────────────────────────

function humanizeFilename(name: string): string {
  return name
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function hostnameOf(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function clamp(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).trimEnd() + "…";
}

function instagramKind(postType: string | undefined): SourceKind {
  switch (postType) {
    case "story":
      return "instagram_story";
    case "reel":
      return "instagram_reel";
    case "carousel":
      return "instagram_carousel";
    default:
      return "instagram_post";
  }
}

// ─── Raw shapes (only the fields we consume) ────────────────────────

type DocsRaw = {
  ingestedAt?: string;
  documents?: Array<{
    source?: string;
    type?: string;
    extracted?: unknown;
  }>;
};

type WebsiteRaw = {
  ingestedAt?: string;
  url?: string;
  extracted?: unknown;
};

type InstagramRaw = {
  ingestedAt?: string;
  posts?: Array<{
    source?: string;
    extracted?: unknown;
  }>;
};

type AdsRaw = {
  ingestedAt?: string;
  ads?: Array<Record<string, unknown> & { source?: string }>;
};

// Source ingest now wraps every leaf as { value, provenance }. Older brands
// may still have flat strings on disk. Read either shape transparently.
function pickString(v: unknown): string | undefined {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && !Array.isArray(v) && "value" in v) {
    const inner = (v as { value: unknown }).value;
    if (typeof inner === "string") return inner;
  }
  return undefined;
}

function instagramCaption(extracted: unknown): string {
  if (!extracted || typeof extracted !== "object") return "";
  const ex = extracted as Record<string, unknown>;
  const cap = ex.caption;
  // New shape: caption.full_text.{value}
  if (cap && typeof cap === "object" && "full_text" in cap) {
    const ft = (cap as { full_text: unknown }).full_text;
    const s = pickString(ft);
    if (s) return s;
  }
  // Old shape: caption is a string directly
  return pickString(cap) ?? "";
}

function instagramPostType(extracted: unknown): string | undefined {
  if (!extracted || typeof extracted !== "object") return undefined;
  const ex = extracted as Record<string, unknown>;
  // New shape: post_metadata.post_type.{value}
  if (ex.post_metadata && typeof ex.post_metadata === "object") {
    const pm = ex.post_metadata as Record<string, unknown>;
    const s = pickString(pm.post_type);
    if (s) return s;
  }
  // Old shape: post_type at the root
  return pickString(ex.post_type);
}

function adHeadline(ad: Record<string, unknown>): string {
  // New shape: variants[0].headline.{value}
  const variants = ad.variants;
  if (Array.isArray(variants) && variants.length > 0) {
    const first = variants[0];
    if (first && typeof first === "object") {
      const s = pickString((first as Record<string, unknown>).headline);
      if (s) return s;
    }
  }
  // Old shape: headline at the root
  return pickString(ad.headline) ?? "";
}

// ─── Channel readers ────────────────────────────────────────────────

async function readChannel<T>(
  slug: string,
  channel: SourceKey,
): Promise<T | null> {
  const filename = CHANNEL_FILE[channel];
  const p = rawPath(slug, filename);
  if (!(await exists(p))) return null;
  try {
    return await readJson<T>(p);
  } catch {
    return null;
  }
}

const CHANNEL_FILE: Record<SourceKey, string> = {
  docs: "brand_docs",
  website: "website",
  instagram: "instagram",
  ads: "meta_ads",
};

// ─── Listing ────────────────────────────────────────────────────────

export async function listSourceItems(slug: string): Promise<SourceItem[]> {
  const items: SourceItem[] = [];

  const docs = await readChannel<DocsRaw>(slug, "docs");
  if (docs?.documents) {
    docs.documents.forEach((doc, i) => {
      const isImage = doc.type === "image";
      items.push({
        itemId: `docs-${i}`,
        channel: "docs",
        kind: isImage ? "image" : "pdf",
        title: doc.source
          ? humanizeFilename(doc.source)
          : isImage
            ? "Untitled image"
            : "Untitled document",
        ingestedAt: docs.ingestedAt,
        sourceRef: doc.source,
        payload: doc.extracted,
      });
    });
  }

  const site = await readChannel<WebsiteRaw>(slug, "website");
  if (site?.url) {
    items.push({
      itemId: "website",
      channel: "website",
      kind: "website",
      title: hostnameOf(site.url),
      subtitle: site.url,
      ingestedAt: site.ingestedAt,
      sourceRef: site.url,
      payload: site.extracted,
    });
  }

  const ig = await readChannel<InstagramRaw>(slug, "instagram");
  if (ig?.posts) {
    ig.posts.forEach((p, i) => {
      const cap = instagramCaption(p.extracted).replace(/\s+/g, " ").trim();
      items.push({
        itemId: `instagram-${i}`,
        channel: "instagram",
        kind: instagramKind(instagramPostType(p.extracted)),
        title: cap
          ? clamp(cap, 90)
          : p.source
            ? humanizeFilename(p.source)
            : "Untitled post",
        ingestedAt: ig.ingestedAt,
        sourceRef: p.source,
        payload: p.extracted,
      });
    });
  }

  const ads = await readChannel<AdsRaw>(slug, "ads");
  if (ads?.ads) {
    ads.ads.forEach((a, i) => {
      const head = adHeadline(a).replace(/\s+/g, " ").trim();
      items.push({
        itemId: `ads-${i}`,
        channel: "ads",
        kind: "ad",
        title: head
          ? clamp(head, 110)
          : a.source
            ? humanizeFilename(a.source)
            : "Untitled ad",
        ingestedAt: ads.ingestedAt,
        sourceRef: a.source,
        payload: a,
      });
    });
  }

  // Order by ingestedAt (channel-level), then by intra-channel index.
  // The channel index falls out of insertion order, so a stable sort
  // on ingestedAt keeps siblings together.
  items.sort((a, b) => {
    const ai = a.ingestedAt ?? "";
    const bi = b.ingestedAt ?? "";
    if (ai === bi) return 0;
    return ai < bi ? -1 : 1;
  });

  return items;
}

export async function readSourceItem(
  slug: string,
  itemId: string,
): Promise<SourceItem | null> {
  const all = await listSourceItems(slug);
  return all.find((i) => i.itemId === itemId) ?? null;
}

// ─── Display helpers ────────────────────────────────────────────────

/** "PDF" / "WEBSITE" / "INSTAGRAM POST" / "META AD" — for the mono
 *  small-caps metadata line under each bibliography entry. */
export function kindLabel(kind: SourceKind): string {
  switch (kind) {
    case "pdf":
      return "PDF";
    case "image":
      return "IMAGE";
    case "website":
      return "WEBSITE";
    case "instagram_post":
      return "INSTAGRAM POST";
    case "instagram_story":
      return "INSTAGRAM STORY";
    case "instagram_reel":
      return "INSTAGRAM REEL";
    case "instagram_carousel":
      return "INSTAGRAM CAROUSEL";
    case "ad":
      return "META AD";
  }
}

/** "12 MAY" / "07 JAN" — short editorial date. Used in the metadata
 *  line as "INDEXED 12 MAY". */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, "0");
  const month = d
    .toLocaleString("en-US", { month: "short" })
    .toUpperCase();
  return `${day} ${month}`;
}

/** Pretty channel labels for the "+ Add a source" chooser. */
export const CHANNEL_LABEL: Record<SourceKey, string> = {
  docs: "Brand docs",
  website: "Website",
  instagram: "Instagram",
  ads: "Meta ads",
};
