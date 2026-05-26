#!/usr/bin/env node
// Exports every prompt in lib/prompts.ts as a readable Markdown file
// under docs/prompts/. The .ts file remains the runtime source of
// truth; the .md files are documentation, regenerated on demand via
// `npm run export-prompts`.
//
// Requires Node 22.6+ for --experimental-strip-types (passed by the
// npm-script wrapper). Node 23.6+ has it on by default.

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PROMPT_BRAND_DOCS_SYSTEM,
  PROMPT_WEBSITE_SYSTEM,
  PROMPT_INSTAGRAM_SYSTEM,
  PROMPT_META_ADS_SYSTEM,
  PROMPT_CODEX_SYSTEM,
  PROMPT_CONCEPTS_SYSTEM,
  PROMPT_DECK_SYSTEM,
  PROMPT_STRATEGIC_PLAN_SYSTEM,
  PROMPT_LAUNCH_CAMPAIGN_SYSTEM,
} from "../lib/prompts.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const outDir = path.join(repoRoot, "docs", "prompts");

// Mirror of the JSDoc comments in lib/prompts.ts. Keep in sync.
const PROMPTS = [
  {
    name: "PROMPT_BRAND_DOCS_SYSTEM",
    slug: "brand-docs",
    purpose:
      "Extracts brand identity from PDFs and brand-pack images (guidelines, decks, transcripts, identity manuals).",
    usedBy: "lib/ingest/brandDocs.ts (per-file vision pass)",
    model: "ATLAS_MODEL — defaults to claude-sonnet-4-6",
    body: PROMPT_BRAND_DOCS_SYSTEM,
  },
  {
    name: "PROMPT_WEBSITE_SYSTEM",
    slug: "website",
    purpose:
      "Extracts brand intelligence from a company's home page after a cheerio-based scrape.",
    usedBy: "lib/ingest/website.ts (single-page crawl)",
    model: "ATLAS_MODEL — defaults to claude-sonnet-4-6",
    body: PROMPT_WEBSITE_SYSTEM,
  },
  {
    name: "PROMPT_INSTAGRAM_SYSTEM",
    slug: "instagram",
    purpose:
      "Reads a single Instagram screenshot (feed post, reel, story, or carousel) and emits a structured analysis.",
    usedBy: "lib/ingest/instagram.ts (per-image vision pass)",
    model: "ATLAS_MODEL — defaults to claude-sonnet-4-6",
    body: PROMPT_INSTAGRAM_SYSTEM,
  },
  {
    name: "PROMPT_META_ADS_SYSTEM",
    slug: "meta-ads",
    purpose:
      "Reads Meta Ad Library screenshots (or scraped Ad Library HTML) and emits a per-ad analysis array.",
    usedBy: "lib/ingest/metaAds.ts (screenshots + URL modes)",
    model: "ATLAS_MODEL — defaults to claude-sonnet-4-6",
    body: PROMPT_META_ADS_SYSTEM,
  },
  {
    name: "PROMPT_CODEX_SYSTEM",
    slug: "codex",
    purpose:
      "Synthesises every raw source into one strategist-grade Codex document (both a machine-readable JSON block and the long-form Markdown the reader sees).",
    usedBy: "lib/synthesis/codex.ts (the /codex Rebuild path)",
    model: "CODEX_MODEL — defaults to claude-opus-4-7 (override via ATLAS_CODEX_MODEL)",
    body: PROMPT_CODEX_SYSTEM,
  },
  {
    name: "PROMPT_CONCEPTS_SYSTEM",
    slug: "concepts",
    purpose:
      "Generates monthly ad concepts grounded in the Codex.",
    usedBy: "lib/generate/concepts.ts",
    model:
      "CONCEPTS_MODEL — defaults to claude-sonnet-4-6 (override via ATLAS_CONCEPTS_MODEL)",
    isFunction: true,
    signature: "PROMPT_CONCEPTS_SYSTEM({ count: number, focus: string }): string",
    exampleArgs: { count: 6, focus: "" },
    body: PROMPT_CONCEPTS_SYSTEM({ count: 6, focus: "" }),
  },
  {
    name: "PROMPT_DECK_SYSTEM",
    slug: "deck",
    purpose:
      "Expands a single picked concept into a full ad copy deck. Branches variant generation on the Codex's evidenced / inferred / recommended tiers and ends with concept- and Codex-fidelity audits.",
    usedBy: 'lib/generate/decks.ts (the "Expand to ad copy" path)',
    model: "DECKS_MODEL — defaults to claude-sonnet-4-6 (override via ATLAS_DECKS_MODEL)",
    body: PROMPT_DECK_SYSTEM,
  },
  {
    name: "PROMPT_STRATEGIC_PLAN_SYSTEM",
    slug: "strategic-plan",
    purpose:
      "Produces a long-form Strategic Marketing Plan grounded in the Codex for a specified timeframe (quarter / 6 months / year).",
    usedBy: "lib/generate/strategicPlan.ts",
    model: "MARKETING_MODEL — defaults to claude-sonnet-4-6 (override via ATLAS_MARKETING_MODEL)",
    body: PROMPT_STRATEGIC_PLAN_SYSTEM,
  },
  {
    name: "PROMPT_LAUNCH_CAMPAIGN_SYSTEM",
    slug: "launch-campaign",
    purpose:
      "Produces a Launch Campaign in the three-phase Pre-Launch / Launch / Post-Launch model for one specific product or initiative.",
    usedBy: "lib/generate/launchCampaign.ts",
    model: "MARKETING_MODEL — defaults to claude-sonnet-4-6 (override via ATLAS_MARKETING_MODEL)",
    body: PROMPT_LAUNCH_CAMPAIGN_SYSTEM,
  },
];

function buildMarkdown(p) {
  const lines = [
    `# ${p.name}`,
    "",
    `**Purpose:** ${p.purpose}`,
    "",
    `**Used by:** ${p.usedBy}`,
    "",
    `**Model:** ${p.model}`,
    "",
  ];

  if (p.isFunction) {
    lines.push(
      `**Type:** Function — takes ${formatArgs(p.exampleArgs)} and returns the rendered system prompt`,
      "",
      "## Function signature",
      "",
      "```ts",
      p.signature,
      "```",
      "",
      "## Rendered prompt at example parameters",
      "",
      `Example call: \`PROMPT_CONCEPTS_SYSTEM(${formatArgs(p.exampleArgs)})\``,
      "",
      "---",
      "",
      p.body,
      "",
    );
  } else {
    lines.push("## Prompt content", "", "---", "", p.body, "");
  }

  return lines.join("\n");
}

function formatArgs(args) {
  // Tight JSON-ish rendering of the example call args.
  const pairs = Object.entries(args).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
  return `{ ${pairs.join(", ")} }`;
}

function buildReadme() {
  const rows = PROMPTS.map((p) => `- [\`${p.name}\`](./${p.slug}.md) — ${p.purpose}`);
  return [
    "# Prompts",
    "",
    "Read-only Markdown export of every prompt atlas sends to Claude.",
    "",
    "These files are documentation; the runtime source of truth is",
    "[`lib/prompts.ts`](../../lib/prompts.ts). To regenerate this folder after",
    "editing a prompt, run:",
    "",
    "```sh",
    "npm run export-prompts",
    "```",
    "",
    "## Index",
    "",
    ...rows,
    "",
  ].join("\n");
}

async function main() {
  await fs.mkdir(outDir, { recursive: true });

  for (const p of PROMPTS) {
    const fullPath = path.join(outDir, `${p.slug}.md`);
    await fs.writeFile(fullPath, buildMarkdown(p), "utf8");
    console.log(
      `wrote ${path.relative(repoRoot, fullPath)} (${p.body.length.toLocaleString()} chars)`,
    );
  }

  const readmePath = path.join(outDir, "README.md");
  await fs.writeFile(readmePath, buildReadme(), "utf8");
  console.log(`wrote ${path.relative(repoRoot, readmePath)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
