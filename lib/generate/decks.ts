import { promises as fs } from "node:fs";
import {
  callStream,
  DECKS_MODEL,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_DECK_SYSTEM } from "@/lib/prompts";
import { buildFrontmatter } from "@/lib/frontmatter";
import { parseConcepts } from "@/lib/parseConcepts";
import {
  codexMdPath,
  exists,
  outputPath,
  outputsDir,
  readText,
  writeText,
} from "@/lib/storage";

export type DeckEvent =
  | {
      type: "start";
      conceptFile: string;
      conceptN: number;
      conceptTitle: string;
      model: string;
    }
  | { type: "delta"; text: string }
  | {
      type: "done";
      filename: string;
      markdownLength: number;
      sectionHeadingCount: number;
    }
  | { type: "error"; message: string };

function isSafeFilename(name: string): boolean {
  return (
    !!name &&
    !name.includes("..") &&
    !name.includes("/") &&
    !name.includes("\\")
  );
}

function stemOf(filename: string): string {
  return filename.endsWith(".md") ? filename.slice(0, -3) : filename;
}

async function nextAvailableDeckFilename(
  slug: string,
  conceptStem: string,
  conceptN: number,
): Promise<string> {
  const dir = outputsDir(slug);
  await fs.mkdir(dir, { recursive: true });
  const base = `${conceptStem}-concept-${conceptN}-deck`;
  const entries = new Set(await fs.readdir(dir));
  let candidate = `${base}.md`;
  let n = 2;
  while (entries.has(candidate)) {
    candidate = `${base}-${n}.md`;
    n++;
  }
  return candidate;
}

function countH2(markdown: string): number {
  const matches = markdown.match(/^##\s+/gm);
  return matches ? matches.length : 0;
}

export async function* generateDeck({
  slug,
  conceptFile,
  conceptN,
  model = DECKS_MODEL,
}: {
  slug: string;
  conceptFile: string;
  conceptN: number;
  model?: string;
}): AsyncGenerator<DeckEvent, void, void> {
  if (!isSafeFilename(conceptFile)) {
    yield { type: "error", message: `Bad conceptFile: "${conceptFile}".` };
    return;
  }

  // The /concepts page links to /ad-copy/new with from=<stem> (no .md
  // suffix), and the API route forwards that verbatim. Storage uses
  // <stem>.md on disk, so we always read with the suffix appended.
  const conceptFilename = conceptFile.endsWith(".md")
    ? conceptFile
    : `${conceptFile}.md`;

  const codexPath = codexMdPath(slug);
  if (!(await exists(codexPath))) {
    yield {
      type: "error",
      message:
        "No Codex on disk. Build the Codex first before expanding to a deck.",
    };
    return;
  }

  const conceptPath = outputPath(slug, conceptFilename);
  if (!(await exists(conceptPath))) {
    yield {
      type: "error",
      message: `Concepts file not found: ${conceptFilename}.`,
    };
    return;
  }

  const conceptsMarkdown = await readText(conceptPath);
  const concepts = parseConcepts(conceptsMarkdown);
  const concept = concepts.find((c) => c.number === conceptN);
  if (!concept) {
    const available = concepts.map((c) => c.number).join(", ") || "none";
    yield {
      type: "error",
      message: `Concept ${conceptN} not found in ${conceptFilename} — file has [${available}].`,
    };
    return;
  }

  const codex = await readText(codexPath);
  const system =
    `${PROMPT_DECK_SYSTEM}\n\n# Reference: Brand Codex\n\n${codex}\n\n# Concept being expanded\n\n${concept.fullText}`;

  yield {
    type: "start",
    conceptFile,
    conceptN,
    conceptTitle: concept.title,
    model,
  };

  const stream = callStream({
    system,
    userContent: [textBlock("Write the full deck for this concept now.")],
    model,
    maxTokens: 8192,
    tag: "deck",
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

  if (!accumulated.trim()) {
    yield { type: "error", message: "Empty response from model." };
    return;
  }

  const filename = await nextAvailableDeckFilename(
    slug,
    stemOf(conceptFilename),
    conceptN,
  );
  const frontmatter = buildFrontmatter({
    brand: slug,
    generatedAt: new Date().toISOString(),
    model,
    command: "decks",
    conceptFile: conceptFilename,
    conceptN,
    conceptTitle: concept.title,
  });
  await writeText(
    outputPath(slug, filename),
    `${frontmatter}\n\n${accumulated.trimStart()}`,
  );

  yield {
    type: "done",
    filename,
    markdownLength: accumulated.length,
    sectionHeadingCount: countH2(accumulated),
  };
}
