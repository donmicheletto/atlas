import { promises as fs } from "node:fs";
import {
  exists,
  outputPath,
  outputsDir,
  readText,
} from "@/lib/storage";
import { parseFrontmatter } from "@/lib/frontmatter";

/**
 * Past-briefs model for Section III.
 *
 * Strategic plans and launch campaigns are saved into outputs/ as
 * markdown files with YAML frontmatter:
 *
 *   {period}-strategic-plan(-N).md             ← strategic
 *   launch-{slug}-campaign(-N).md              ← launch
 *
 * listBriefs walks outputs/, matches both patterns, and returns one
 * BriefEntry per file. The detail page (/marketing/[name]) reads a
 * single brief by basename (no .md).
 */

export type BriefKind = "strategic" | "launch";

export type BriefEntry = {
  name: string;        // filename WITHOUT .md (the route segment)
  filename: string;    // filename WITH .md (on-disk)
  kind: BriefKind;
  title: string;       // body-serif italic display title
  dateLine: string;    // mono short date used in the list
  updatedAt: string;
  meta: Record<string, string>;
};

const STRATEGIC_RE = /-strategic-plan(?:-\d+)?\.md$/;
const LAUNCH_RE = /^launch-.+-campaign(?:-\d+)?\.md$/;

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

function titleForStrategic(
  filename: string,
  meta: Record<string, string>,
): string {
  // The author may add a `title:` frontmatter field. If not, fall
  // back to a humanized period (2026-q3-strategic-plan → "2026 Q3").
  if (meta.title) return meta.title;
  const match = filename.match(/^(.+?)-strategic-plan(?:-\d+)?\.md$/);
  const period = (match?.[1] ?? "").toUpperCase().replace(/-/g, " ");
  const tfLabel =
    meta.timeframe === "year"
      ? "Annual plan"
      : meta.timeframe === "6_months"
        ? "6-month plan"
        : "Quarterly plan";
  return period ? `${period} · ${tfLabel}` : tfLabel;
}

function titleForLaunch(
  filename: string,
  meta: Record<string, string>,
): string {
  if (meta.title) return meta.title;
  const what = meta.what_launching;
  if (what) return what;
  // Last resort: humanize the slug between "launch-" and "-campaign"
  const match = filename.match(/^launch-(.+?)-campaign(?:-\d+)?\.md$/);
  const slug = match?.[1] ?? "";
  return slug.replace(/-/g, " ");
}

export async function listBriefs(slug: string): Promise<BriefEntry[]> {
  const dir = outputsDir(slug);
  if (!(await exists(dir))) return [];
  const names = (await fs.readdir(dir)).filter(
    (n) => STRATEGIC_RE.test(n) || LAUNCH_RE.test(n),
  );
  const out: BriefEntry[] = [];
  for (const filename of names) {
    const kind: BriefKind = LAUNCH_RE.test(filename)
      ? "launch"
      : "strategic";
    const stat = await fs.stat(`${dir}/${filename}`);
    const text = await readText(outputPath(slug, filename));
    const { meta } = parseFrontmatter(text);
    const title =
      kind === "strategic"
        ? titleForStrategic(filename, meta)
        : titleForLaunch(filename, meta);
    out.push({
      name: filename.replace(/\.md$/, ""),
      filename,
      kind,
      title,
      dateLine: shortListDate(stat.mtime.toISOString()),
      updatedAt: stat.mtime.toISOString(),
      meta,
    });
  }
  out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return out;
}

export type BriefDetail = {
  entry: BriefEntry;
  body: string;
};

export async function readBrief(
  slug: string,
  name: string,
): Promise<BriefDetail | null> {
  const filename = `${name}.md`;
  const p = outputPath(slug, filename);
  if (!(await exists(p))) return null;
  if (!STRATEGIC_RE.test(filename) && !LAUNCH_RE.test(filename)) return null;
  const text = await readText(p);
  const { meta, body } = parseFrontmatter(text);
  const kind: BriefKind = LAUNCH_RE.test(filename) ? "launch" : "strategic";
  const stat = await fs.stat(p);
  const title =
    kind === "strategic"
      ? titleForStrategic(filename, meta)
      : titleForLaunch(filename, meta);
  return {
    entry: {
      name,
      filename,
      kind,
      title,
      dateLine: shortListDate(stat.mtime.toISOString()),
      updatedAt: stat.mtime.toISOString(),
      meta,
    },
    body,
  };
}

export const BRIEF_KIND_LABEL: Record<BriefKind, string> = {
  strategic: "STRATEGIC PLAN",
  launch: "LAUNCH CAMPAIGN",
};
