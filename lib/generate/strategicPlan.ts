import { promises as fs } from "node:fs";
import {
  callStream,
  MARKETING_MODEL,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_STRATEGIC_PLAN_SYSTEM } from "@/lib/prompts";
import { buildFrontmatter } from "@/lib/frontmatter";
import {
  codexMdPath,
  exists,
  outputPath,
  outputsDir,
  readText,
  writeText,
} from "@/lib/storage";

export type Timeframe = "quarter" | "6_months" | "year";

export type StrategicPlanEvent =
  | {
      type: "start";
      timeframe: Timeframe;
      timeframeLabel: string;
      focus_notes: string;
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

function timeframeSuffix(timeframe: Timeframe, date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth(); // 0-11
  if (timeframe === "year") return `${year}-annual`;
  if (timeframe === "6_months") {
    const half = month < 6 ? "H1" : "H2";
    return `${year}-${half}`;
  }
  const quarter = Math.floor(month / 3) + 1;
  return `${year}-Q${quarter}`;
}

function timeframeLabel(timeframe: Timeframe, date: Date = new Date()): string {
  const suffix = timeframeSuffix(timeframe, date);
  if (timeframe === "year") return suffix.replace("-annual", " (annual)");
  return suffix;
}

async function nextAvailableFilename(
  slug: string,
  suffix: string,
): Promise<string> {
  const dir = outputsDir(slug);
  await fs.mkdir(dir, { recursive: true });
  const base = `${suffix}-strategic-plan`;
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

export async function* generateStrategicPlan({
  slug,
  timeframe,
  focus_notes,
  model = MARKETING_MODEL,
}: {
  slug: string;
  timeframe: Timeframe;
  focus_notes: string;
  model?: string;
}): AsyncGenerator<StrategicPlanEvent, void, void> {
  const codexPath = codexMdPath(slug);
  if (!(await exists(codexPath))) {
    yield {
      type: "error",
      message:
        "No Codex on disk. Build the Codex first before generating a strategic plan.",
    };
    return;
  }

  const codex = await readText(codexPath);
  const now = new Date();
  const label = timeframeLabel(timeframe, now);
  const suffix = timeframeSuffix(timeframe, now);

  const userBrief =
    `Timeframe: ${label}` +
    (focus_notes.trim()
      ? `\n\nAdditional focus notes from the user:\n${focus_notes.trim()}`
      : "");

  const system = `${PROMPT_STRATEGIC_PLAN_SYSTEM}\n\n# Reference: Brand Codex\n\n${codex}\n\n# This plan's brief\n\n${userBrief}`;

  yield {
    type: "start",
    timeframe,
    timeframeLabel: label,
    focus_notes,
    model,
  };

  const stream = callStream({
    system,
    userContent: [textBlock("Generate the strategic plan now.")],
    model,
    maxTokens: 16384,
    tag: "strategic-plan",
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

  const filename = await nextAvailableFilename(slug, suffix);
  const frontmatter = buildFrontmatter({
    brand: slug,
    generatedAt: new Date().toISOString(),
    model,
    command: "marketing-strategic",
    timeframe,
    focus_notes,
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
