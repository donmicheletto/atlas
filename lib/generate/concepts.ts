import { promises as fs } from "node:fs";
import {
  callStream,
  CONCEPTS_MODEL,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_CONCEPTS_SYSTEM } from "@/lib/prompts";
import { buildFrontmatter } from "@/lib/frontmatter";
import {
  codexMdPath,
  exists,
  outputPath,
  outputsDir,
  readText,
  writeText,
} from "@/lib/storage";

export type ConceptsEvent =
  | { type: "start"; count: number; focus: string; model: string }
  | { type: "delta"; text: string }
  | {
      type: "done";
      filename: string;
      markdownLength: number;
      conceptHeadingCount: number;
    }
  | { type: "error"; message: string };

function monthSlug(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

async function nextAvailableFilename(slug: string): Promise<string> {
  const dir = outputsDir(slug);
  await fs.mkdir(dir, { recursive: true });
  const base = `${monthSlug()}-concepts`;
  const entries = new Set(await fs.readdir(dir));
  let candidate = `${base}.md`;
  let n = 2;
  while (entries.has(candidate)) {
    candidate = `${base}-${n}.md`;
    n++;
  }
  return candidate;
}

function countConceptHeadings(markdown: string): number {
  const matches = markdown.match(/^##\s+Concept\s+\d+\s*:/gim);
  return matches ? matches.length : 0;
}

export async function* generateConcepts({
  slug,
  count,
  focus,
  model = CONCEPTS_MODEL,
}: {
  slug: string;
  count: number;
  focus: string;
  model?: string;
}): AsyncGenerator<ConceptsEvent, void, void> {
  const codexPath = codexMdPath(slug);
  if (!(await exists(codexPath))) {
    yield {
      type: "error",
      message:
        "No Codex on disk. Build the Codex first before generating concepts.",
    };
    return;
  }
  const codex = await readText(codexPath);

  const conceptsPrompt = PROMPT_CONCEPTS_SYSTEM({ count, focus });
  const system = `${conceptsPrompt}\n\n# Reference: Brand Codex\n\n${codex}`;

  yield { type: "start", count, focus, model };

  const stream = callStream({
    system,
    userContent: [textBlock("Generate the concepts now.")],
    model,
    maxTokens: 8192,
    tag: "concepts",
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

  const filename = await nextAvailableFilename(slug);
  const frontmatter = buildFrontmatter({
    brand: slug,
    generatedAt: new Date().toISOString(),
    model,
    command: "concepts",
    focus,
    count,
  });
  const fileContent = `${frontmatter}\n\n${accumulated.trimStart()}`;
  await writeText(outputPath(slug, filename), fileContent);

  const conceptHeadingCount = countConceptHeadings(accumulated);
  yield {
    type: "done",
    filename,
    markdownLength: accumulated.length,
    conceptHeadingCount,
  };
}

