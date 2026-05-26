import { promises as fs } from "node:fs";
import {
  callStream,
  MARKETING_MODEL,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_LAUNCH_CAMPAIGN_SYSTEM } from "@/lib/prompts";
import { buildFrontmatter } from "@/lib/frontmatter";
import { slugify } from "@/lib/slugify";
import {
  codexMdPath,
  exists,
  outputPath,
  outputsDir,
  readText,
  writeText,
} from "@/lib/storage";

export type LaunchCampaignEvent =
  | {
      type: "start";
      what_launching: string;
      launch_date: string;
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

async function nextAvailableFilename(
  slug: string,
  whatStem: string,
): Promise<string> {
  const dir = outputsDir(slug);
  await fs.mkdir(dir, { recursive: true });
  const base = `launch-${whatStem}-campaign`;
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

export async function* generateLaunchCampaign({
  slug,
  what_launching,
  launch_date,
  additional_context,
  model = MARKETING_MODEL,
}: {
  slug: string;
  what_launching: string;
  launch_date: string;
  additional_context: string;
  model?: string;
}): AsyncGenerator<LaunchCampaignEvent, void, void> {
  const codexPath = codexMdPath(slug);
  if (!(await exists(codexPath))) {
    yield {
      type: "error",
      message:
        "No Codex on disk. Build the Codex first before generating a launch campaign.",
    };
    return;
  }

  const codex = await readText(codexPath);

  const briefLines: string[] = [`What's launching: ${what_launching.trim()}`];
  if (launch_date.trim()) briefLines.push(`Launch date: ${launch_date.trim()}`);
  if (additional_context.trim()) {
    briefLines.push("", "Additional context from the user:", additional_context.trim());
  }
  const userBrief = briefLines.join("\n");

  const system = `${PROMPT_LAUNCH_CAMPAIGN_SYSTEM}\n\n# Reference: Brand Codex\n\n${codex}\n\n# This launch's brief\n\n${userBrief}`;

  yield {
    type: "start",
    what_launching,
    launch_date,
    model,
  };

  const stream = callStream({
    system,
    userContent: [
      textBlock(`Generate the launch campaign for "${what_launching.trim()}" now.`),
    ],
    model,
    maxTokens: 16384,
    tag: "launch-campaign",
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

  let stem: string;
  try {
    stem = slugify(what_launching).slice(0, 60).replace(/-+$/, "");
  } catch {
    stem = "untitled";
  }
  if (!stem) stem = "untitled";

  const filename = await nextAvailableFilename(slug, stem);
  const frontmatter = buildFrontmatter({
    brand: slug,
    generatedAt: new Date().toISOString(),
    model,
    command: "marketing-launch",
    what_launching,
    launch_date,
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
