import { promises as fs } from "node:fs";
import {
  exists,
  outputPath,
  outputsDir,
  readText,
} from "@/lib/storage";
import { parseFrontmatter } from "@/lib/frontmatter";

/**
 * Past ad copy decks for Section IV.
 *
 * Deck files are saved as `{concept-stem}-concept-{N}-deck(-X).md`,
 * with frontmatter capturing `conceptTitle` and `conceptFile`. The
 * pull-quote list shows the concept title in display serif, the
 * first headline variant as an italic pull quote, and the source
 * concept + generation date in mono small caps.
 */

export type DeckEntry = {
  name: string;        // filename WITHOUT .md (route segment)
  filename: string;
  conceptTitle: string;
  conceptFile?: string;
  firstHeadline: string;
  dateLine: string;
  updatedAt: string;
  meta: Record<string, string>;
};

const DECK_RE = /-concept-\d+-deck(?:-\d+)?\.md$/;

function shortListDate(iso: string): string {
  const d = new Date(iso);
  return d
    .toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
}

/**
 * Pull the first headline variant from the deck body.
 *
 * Two formats are accepted under "## Headline variants":
 *
 *   Legacy (PROMPT_DECK_SYSTEM pre-rewrite):
 *     ## Headline variants
 *     1. First headline.
 *     2. Second…
 *
 *   Current (tier-aware prompt — variants in blockquotes, preceded by
 *   a **Variant N** marker and three italic annotation lines):
 *     ## Headline variants
 *     **Variant 1**
 *     *Mechanism:* …
 *     *Codex tier:* …
 *     *Hypothesis:* …
 *     > **First headline.**
 *
 * Both are matched in order: first numbered item wins; if none, the
 * first blockquote line wins. Variant markers and annotation lines
 * are skipped. If neither shape matches we fall back to the first
 * non-empty non-heading line of the body.
 */
function extractFirstHeadline(body: string): string {
  const lines = body.split("\n");
  let inHeadlineSection = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (/^##\s+Headline variants/i.test(line)) {
      inHeadlineSection = true;
      continue;
    }
    if (!inHeadlineSection) continue;
    if (!line) continue;
    if (line.startsWith("##")) break;
    // Skip variant markers ("**Variant 1**") and italic annotation
    // lines ("*Mechanism:* …", "*Codex tier:* …", "*Hypothesis:* …").
    if (/^\*\*variant\s+\d+\*\*\s*$/i.test(line)) continue;
    if (/^\*[A-Za-z][^*]*\*/.test(line)) continue;
    const numbered = line.match(/^\d+\.\s+(.+?)$/);
    if (numbered) return cleanHeadline(numbered[1]);
    const quoted = line.match(/^>\s*(.+?)$/);
    if (quoted) return cleanHeadline(quoted[1]);
  }
  // Fallback — first non-heading non-empty line.
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) continue;
    if (line.startsWith("---")) continue;
    return cleanHeadline(line).slice(0, 180);
  }
  return "";
}

function cleanHeadline(s: string): string {
  return s.trim().replace(/\*\*/g, "").trim();
}

function fallbackConceptTitle(filename: string): string {
  const stem = filename.replace(/\.md$/, "");
  const m = stem.match(/concept-(\d+)/);
  if (m) return `Concept ${m[1]}`;
  return stem;
}

export async function listDecks(slug: string): Promise<DeckEntry[]> {
  const dir = outputsDir(slug);
  if (!(await exists(dir))) return [];
  const names = (await fs.readdir(dir)).filter((n) => DECK_RE.test(n));
  const out: DeckEntry[] = [];
  for (const filename of names) {
    const stat = await fs.stat(`${dir}/${filename}`);
    const text = await readText(outputPath(slug, filename));
    const { meta, body } = parseFrontmatter(text);
    out.push({
      name: filename.replace(/\.md$/, ""),
      filename,
      conceptTitle: meta.conceptTitle || fallbackConceptTitle(filename),
      conceptFile: meta.conceptFile,
      firstHeadline: extractFirstHeadline(body),
      dateLine: shortListDate(stat.mtime.toISOString()),
      updatedAt: stat.mtime.toISOString(),
      meta,
    });
  }
  out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return out;
}

export type DeckDetail = {
  entry: DeckEntry;
  body: string;
};

export async function readDeck(
  slug: string,
  name: string,
): Promise<DeckDetail | null> {
  const filename = `${name}.md`;
  if (!DECK_RE.test(filename)) return null;
  const p = outputPath(slug, filename);
  if (!(await exists(p))) return null;
  const text = await readText(p);
  const { meta, body } = parseFrontmatter(text);
  const stat = await fs.stat(p);
  return {
    entry: {
      name,
      filename,
      conceptTitle: meta.conceptTitle || fallbackConceptTitle(filename),
      conceptFile: meta.conceptFile,
      firstHeadline: extractFirstHeadline(body),
      dateLine: shortListDate(stat.mtime.toISOString()),
      updatedAt: stat.mtime.toISOString(),
      meta,
    },
    body,
  };
}
