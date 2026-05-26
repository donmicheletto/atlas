import { promises as fs } from "node:fs";
import {
  codexJsonPath,
  codexMdPath,
  exists,
  readJson,
} from "@/lib/storage";

export type CodexState = {
  /** True if either codex.md or codex.json exists on disk. */
  exists: boolean;
  /** Positioning one-liner pulled from codex.json, or null. */
  positioning: string | null;
  /** Latest mtime across the Codex files as ISO, or null. */
  updatedAt: string | null;
};

/**
 * Read the on-disk state of a brand's Codex.
 *
 * Single source of truth for the "is the Codex built / what does it
 * say" question. Replaces the previous duplicated readPositioning
 * helpers that all read codex.json's now-legacy `one_line_positioning`
 * key. The current PROMPT_CODEX_SYSTEM nests positioning at
 * `positioning.one_line`; both shapes are accepted here for backward
 * compatibility with codex.json files synthesized under the old prompt.
 */
export async function readCodexState(slug: string): Promise<CodexState> {
  const jsonPath = codexJsonPath(slug);
  const mdPath = codexMdPath(slug);
  const [jsonStat, mdStat] = await Promise.all([
    statOrNull(jsonPath),
    statOrNull(mdPath),
  ]);

  const codexExists = Boolean(jsonStat) || Boolean(mdStat);
  const updatedAt = latestMtime(jsonStat, mdStat);

  if (!codexExists) {
    return { exists: false, positioning: null, updatedAt: null };
  }

  let positioning: string | null = null;
  if (jsonStat && (await exists(jsonPath))) {
    try {
      const codex = await readJson<{
        positioning?: { one_line?: string };
        one_line_positioning?: string;
      }>(jsonPath);
      const fromNew = codex.positioning?.one_line?.trim();
      const fromLegacy = codex.one_line_positioning?.trim();
      const value = fromNew || fromLegacy || "";
      positioning = value.length > 0 ? value : null;
    } catch {
      // Malformed codex.json — treat positioning as unknown.
    }
  }

  return { exists: codexExists, positioning, updatedAt };
}

async function statOrNull(p: string) {
  try {
    return await fs.stat(p);
  } catch {
    return null;
  }
}

function latestMtime(
  ...stats: Array<Awaited<ReturnType<typeof statOrNull>>>
): string | null {
  const valid = stats.filter((s): s is NonNullable<typeof s> => s !== null);
  if (valid.length === 0) return null;
  const max = valid.reduce((a, b) => (a.mtime > b.mtime ? a : b));
  return max.mtime.toISOString();
}
