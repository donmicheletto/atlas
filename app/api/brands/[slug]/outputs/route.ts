import type { NextRequest } from "next/server";
import { promises as fs } from "node:fs";
import { outputsDir, exists, readMeta } from "@/lib/storage";

export const runtime = "nodejs";

export type OutputKind =
  | "concepts"
  | "deck"
  | "strategic-plan"
  | "launch-campaign";

function detectKind(filename: string): OutputKind {
  if (/-strategic-plan(?:-\d+)?\.md$/.test(filename)) return "strategic-plan";
  if (/^launch-.+-campaign(?:-\d+)?\.md$/.test(filename)) return "launch-campaign";
  if (filename.includes("-deck")) return "deck";
  return "concepts";
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) {
    return Response.json({ error: "Brand not found." }, { status: 404 });
  }
  const dir = outputsDir(slug);
  if (!(await exists(dir))) {
    return Response.json({ files: [] });
  }
  const entries = await fs.readdir(dir);
  const files: Array<{
    name: string;
    updatedAt: string;
    kind: OutputKind;
  }> = [];
  for (const name of entries) {
    if (!name.endsWith(".md")) continue;
    const stat = await fs.stat(`${dir}/${name}`);
    files.push({
      name,
      updatedAt: stat.mtime.toISOString(),
      kind: detectKind(name),
    });
  }
  files.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return Response.json({ files });
}
