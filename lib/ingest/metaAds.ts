import path from "node:path";
import * as cheerio from "cheerio";
import {
  call,
  extractJson,
  imageBlockFromBuffer,
  imageMediaTypeFromExt,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_META_ADS_SYSTEM } from "@/lib/prompts";
import { readRaw, writeRaw } from "@/lib/storage";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const STRIP_TAGS = [
  "script",
  "style",
  "nav",
  "footer",
  "header",
  "noscript",
  "svg",
  "form",
];

const NOISE_PATTERNS = ["cookie", "popup", "modal", "consent", "banner"];

const THIN_THRESHOLD = 500;

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

export type IngestImageInput = { name: string; data: Buffer };

export type AdEntry = Record<string, unknown>;

export type MetaAdsResult = {
  ingestedAt: string;
  sourceType: "url" | "screenshots";
  source: string;
  ads: AdEntry[];
  // Screenshots mode only: filenames we've already called Claude on, including
  // those that returned zero ads. Used for resumability so we don't re-pay for
  // empty screenshots on a resume.
  processedFiles?: string[];
};

export type IngestAdsFromUrlOutput = {
  result: MetaAdsResult;
  warning: string | null;
};

export type AdsScreenshotsSummary = {
  filesProcessed: number;
  adsExtracted: number;
  errors: number;
};

export type MetaAdsEvent =
  | {
      type: "start";
      total: number;
      alreadyDone: number;
      skipped: number;
    }
  | { type: "progress"; current: number; total: number; file: string }
  | {
      type: "file_done";
      current: number;
      total: number;
      file: string;
      adsFound: number;
    }
  | {
      type: "file_error";
      current: number;
      total: number;
      file: string;
      message: string;
    }
  | {
      type: "done";
      result: MetaAdsResult;
      summary: AdsScreenshotsSummary;
    };

function fetchAndClean(url: string): Promise<{
  cleanedText: string;
  rawTextLength: number;
}> {
  return (async () => {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        "User-Agent": DESKTOP_UA,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      throw new Error(
        `Fetch failed: HTTP ${res.status} ${res.statusText} for ${url}`,
      );
    }
    const html = await res.text();
    const $ = cheerio.load(html);
    for (const tag of STRIP_TAGS) $(tag).remove();
    for (const pattern of NOISE_PATTERNS) {
      $(`[class*="${pattern}"]`).remove();
      $(`[id*="${pattern}"]`).remove();
    }
    $("[aria-hidden='true']").remove();

    const bodyText = $("body").text().replace(/\s+/g, " ").trim();
    const cleaned = `URL: ${url}\n\nCLEANED BODY:\n${bodyText}`;
    return { cleanedText: cleaned, rawTextLength: bodyText.length };
  })();
}

function isArrayOfRecords(value: unknown): value is AdEntry[] {
  return Array.isArray(value);
}

function coerceAdsArray(extracted: unknown): AdEntry[] {
  if (isArrayOfRecords(extracted)) return extracted as AdEntry[];
  if (extracted && typeof extracted === "object") {
    // tolerate a wrapper like {ads: [...]}
    const maybe = (extracted as { ads?: unknown }).ads;
    if (isArrayOfRecords(maybe)) return maybe as AdEntry[];
    // tolerate a single ad object
    return [extracted as AdEntry];
  }
  return [];
}

export async function ingestAdsFromUrl({
  slug,
  url,
}: {
  slug: string;
  url: string;
}): Promise<IngestAdsFromUrlOutput> {
  const { cleanedText, rawTextLength } = await fetchAndClean(url);

  const warning =
    rawTextLength < THIN_THRESHOLD
      ? `Extracted body text was thin (${rawTextLength} chars). The Meta Ad Library is JS-heavy — consider uploading screenshots instead for reliable extraction.`
      : null;

  const text = await call({
    system: PROMPT_META_ADS_SYSTEM,
    userContent: [textBlock(cleanedText)],
    maxTokens: 8192,
    tag: "meta-ads-ingest",
  });
  const extracted = extractJson(text);
  const ads = coerceAdsArray(extracted);

  const result: MetaAdsResult = {
    ingestedAt: new Date().toISOString(),
    sourceType: "url",
    source: url,
    ads,
  };
  await writeRaw(slug, "meta_ads", result);
  return { result, warning };
}

function ensureImage(filename: string): void {
  const ext = path.extname(filename).toLowerCase();
  if (!IMAGE_EXTS.has(ext)) {
    throw new Error(
      `"${filename}" is not a supported image (need .jpg, .jpeg, .png, .gif, .webp).`,
    );
  }
}

function summarize(
  ads: AdEntry[],
  processedFiles: Set<string>,
): AdsScreenshotsSummary {
  let errors = 0;
  for (const ad of ads) {
    if ("error" in ad) errors++;
  }
  return {
    filesProcessed: processedFiles.size,
    adsExtracted: ads.filter((a) => !("error" in a)).length,
    errors,
  };
}

export async function* ingestAdsFromScreenshots({
  slug,
  files,
}: {
  slug: string;
  files: IngestImageInput[];
}): AsyncGenerator<MetaAdsEvent, void, void> {
  const existing = await readRaw<MetaAdsResult>(slug, "meta_ads");
  const carryOver =
    existing && existing.sourceType === "screenshots" && Array.isArray(existing.ads)
      ? existing.ads
      : [];
  const processedFiles = new Set<string>(existing?.processedFiles ?? []);
  // Back-fill processed-files set from any ad.source we already have, so
  // resumability still works if the JSON was written before processedFiles existed.
  for (const ad of carryOver) {
    const src = (ad as { source?: unknown }).source;
    if (typeof src === "string") processedFiles.add(src);
  }
  const ads: AdEntry[] = [...carryOver];

  const toProcess = files.filter((f) => !processedFiles.has(f.name));
  const skipped = files.length - toProcess.length;

  yield {
    type: "start",
    total: toProcess.length,
    alreadyDone: processedFiles.size,
    skipped,
  };

  for (let i = 0; i < toProcess.length; i++) {
    const file = toProcess[i];
    const current = i + 1;
    yield { type: "progress", current, total: toProcess.length, file: file.name };

    try {
      ensureImage(file.name);
      const mediaType = imageMediaTypeFromExt(file.name);
      const text = await call({
        system: PROMPT_META_ADS_SYSTEM,
        userContent: [
          imageBlockFromBuffer(file.data, mediaType),
          textBlock(
            `Source filename: ${file.name}. Identify each ad in the screenshot per the system prompt and return a JSON array.`,
          ),
        ],
        maxTokens: 8192,
        tag: "meta-ads-ingest",
      });
      const extracted = extractJson(text);
      const parsed = coerceAdsArray(extracted);
      for (const ad of parsed) {
        ads.push({ source: file.name, ...(ad as object) });
      }
      processedFiles.add(file.name);
      await writeRaw(slug, "meta_ads", {
        ingestedAt: new Date().toISOString(),
        sourceType: "screenshots",
        source: "screenshots",
        ads,
        processedFiles: [...processedFiles],
      } satisfies MetaAdsResult);
      yield {
        type: "file_done",
        current,
        total: toProcess.length,
        file: file.name,
        adsFound: parsed.length,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      ads.push({ source: file.name, error: message });
      processedFiles.add(file.name);
      await writeRaw(slug, "meta_ads", {
        ingestedAt: new Date().toISOString(),
        sourceType: "screenshots",
        source: "screenshots",
        ads,
        processedFiles: [...processedFiles],
      } satisfies MetaAdsResult);
      yield {
        type: "file_error",
        current,
        total: toProcess.length,
        file: file.name,
        message,
      };
    }
  }

  const result: MetaAdsResult = {
    ingestedAt: new Date().toISOString(),
    sourceType: "screenshots",
    source: "screenshots",
    ads,
    processedFiles: [...processedFiles],
  };
  await writeRaw(slug, "meta_ads", result);
  yield { type: "done", result, summary: summarize(ads, processedFiles) };
}
