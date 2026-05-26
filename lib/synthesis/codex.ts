import {
  callStream,
  CODEX_MODEL,
  extractJson,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_CODEX_SYSTEM } from "@/lib/prompts";
import {
  allRaw,
  brandDir,
  codexJsonPath,
  codexMdPath,
  readMeta,
  writeJson,
  writeText,
} from "@/lib/storage";
import path from "node:path";
import { promises as fs } from "node:fs";

const JSON_DELIM = "===JSON===";
const MD_DELIM = "===MARKDOWN===";

const SOURCE_LABELS: Record<string, string> = {
  brand_docs: "Brand docs (PDFs + brand-pack images)",
  website: "Website scrape",
  instagram: "Instagram screenshots",
  meta_ads: "Meta ads",
};

export type CodexBuildEvent =
  | { type: "start"; sources: string[]; brand: string; model: string }
  | { type: "delta"; text: string }
  | {
      type: "done";
      updatedAt: string;
      markdownLength: number;
      jsonKeys: string[];
    }
  | { type: "error"; message: string };

function composeUserMessage(
  brandName: string,
  raw: Record<string, unknown>,
): string {
  const sections: string[] = [`# Brand: ${brandName}`];
  const keys = Object.keys(raw).sort();
  for (const key of keys) {
    const label = SOURCE_LABELS[key] ?? key;
    sections.push(
      [
        `## Source: ${key}.json (${label})`,
        "",
        "```json",
        JSON.stringify(raw[key], null, 2),
        "```",
      ].join("\n"),
    );
  }
  sections.push(
    "Synthesize the Codex per the system prompt. Output the ===JSON=== and ===MARKDOWN=== sections in that exact order with the literal delimiters.",
  );
  return sections.join("\n\n");
}

export type SplitOutcome =
  | { ok: true; json: unknown; markdown: string }
  | { ok: false; reason: string };

export function splitCodexOutput(full: string): SplitOutcome {
  const jsonIdx = full.indexOf(JSON_DELIM);
  const mdIdx = full.indexOf(MD_DELIM);
  if (jsonIdx === -1 || mdIdx === -1 || mdIdx <= jsonIdx) {
    return {
      ok: false,
      reason: `Could not find both ${JSON_DELIM} and ${MD_DELIM} delimiters in order.`,
    };
  }
  const jsonBlob = full.slice(jsonIdx + JSON_DELIM.length, mdIdx).trim();
  const markdown = full.slice(mdIdx + MD_DELIM.length).trim();
  let parsed: unknown;
  try {
    parsed = extractJson(jsonBlob);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, reason: `JSON parse failed: ${message}` };
  }
  if (!markdown) {
    return { ok: false, reason: "Markdown section was empty." };
  }
  return { ok: true, json: parsed, markdown };
}

export async function* buildCodex({
  slug,
}: {
  slug: string;
}): AsyncGenerator<CodexBuildEvent, void, void> {
  const brand = await readMeta(slug);
  if (!brand) {
    yield { type: "error", message: `Brand "${slug}" not found.` };
    return;
  }

  const raw = await allRaw(slug);
  const sourceKeys = Object.keys(raw);
  if (sourceKeys.length === 0) {
    yield {
      type: "error",
      message:
        "No raw sources ingested yet. Add brand docs, a website scrape, Instagram screenshots, or Meta ads first.",
    };
    return;
  }

  yield {
    type: "start",
    sources: sourceKeys,
    brand: brand.name,
    model: CODEX_MODEL,
  };

  const userMessage = composeUserMessage(brand.name, raw);
  const stream = callStream({
    system: PROMPT_CODEX_SYSTEM,
    userContent: [textBlock(userMessage)],
    model: CODEX_MODEL,
    maxTokens: 16384,
    tag: "codex",
  });

  let accumulated = "";
  try {
    for await (const chunk of stream.chunks) {
      accumulated += chunk;
      yield { type: "delta", text: chunk };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    yield { type: "error", message: `Stream interrupted: ${message}` };
    return;
  }

  const split = splitCodexOutput(accumulated);
  if (!split.ok) {
    const rawPath = path.join(brandDir(slug), "codex.raw.txt");
    await writeText(rawPath, accumulated);
    yield {
      type: "error",
      message: `${split.reason} Raw response saved to codex.raw.txt for recovery.`,
    };
    return;
  }

  await writeJson(codexJsonPath(slug), split.json);
  await writeText(codexMdPath(slug), split.markdown);

  // Clean up any prior raw text file from a previous failed build.
  const rawPathToClear = path.join(brandDir(slug), "codex.raw.txt");
  await fs.rm(rawPathToClear, { force: true });

  const stat = await fs.stat(codexMdPath(slug));
  yield {
    type: "done",
    updatedAt: stat.mtime.toISOString(),
    markdownLength: split.markdown.length,
    jsonKeys:
      split.json && typeof split.json === "object"
        ? Object.keys(split.json as Record<string, unknown>)
        : [],
  };
}
