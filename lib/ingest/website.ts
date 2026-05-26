import * as cheerio from "cheerio";
import { call, extractJson, textBlock } from "@/lib/anthropic";
import { PROMPT_WEBSITE_SYSTEM } from "@/lib/prompts";
import { writeRaw } from "@/lib/storage";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const NOISE_PATTERNS = [
  "cookie",
  "popup",
  "modal",
  "newsletter",
  "banner",
  "consent",
  "subscribe-overlay",
];

const STRIP_TAGS = ["script", "style", "nav", "footer", "header", "noscript", "svg", "form"];

const THIN_THRESHOLD = 500;

export type WebsiteResult = {
  ingestedAt: string;
  url: string;
  rawTextLength: number;
  extracted: unknown;
};

export type IngestWebsiteOutput = {
  result: WebsiteResult;
  warning: string | null;
};

export async function fetchAndCleanSite(url: string): Promise<{
  cleanedText: string;
  rawTextLength: number;
}> {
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

  const title = $("title").first().text().trim();
  const description =
    $('meta[name="description"]').attr("content")?.trim() ?? "";
  const headings: string[] = [];
  $("h1, h2, h3").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text) headings.push(text);
  });

  const mainEl = $("main").first();
  const bodyText = (mainEl.length ? mainEl : $("body"))
    .text()
    .replace(/\s+/g, " ")
    .trim();

  const sections: string[] = [];
  if (title) sections.push(`TITLE: ${title}`);
  if (description) sections.push(`META DESCRIPTION: ${description}`);
  if (headings.length) sections.push(`HEADINGS:\n- ${headings.join("\n- ")}`);
  if (bodyText) sections.push(`BODY:\n${bodyText}`);
  const cleanedText = sections.join("\n\n");

  return { cleanedText, rawTextLength: bodyText.length };
}

export async function ingestWebsite({
  slug,
  url,
}: {
  slug: string;
  url: string;
}): Promise<IngestWebsiteOutput> {
  const { cleanedText, rawTextLength } = await fetchAndCleanSite(url);

  const warning =
    rawTextLength < THIN_THRESHOLD
      ? `Extracted body text was thin (${rawTextLength} chars). The site may be JS-only; consider ingesting screenshots of key pages instead.`
      : null;

  const userBody = `URL: ${url}\n\nCLEANED CONTENT:\n${cleanedText}`;
  const text = await call({
    system: PROMPT_WEBSITE_SYSTEM,
    userContent: [textBlock(userBody)],
    maxTokens: 8192,
    tag: "website-ingest",
  });
  const extracted = extractJson(text);

  const result: WebsiteResult = {
    ingestedAt: new Date().toISOString(),
    url,
    rawTextLength,
    extracted,
  };
  await writeRaw(slug, "website", result);

  return { result, warning };
}
