import type { NextRequest } from "next/server";
import { promises as fs } from "node:fs";
import { codexMdPath, exists, readText } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const p = codexMdPath(slug);
  if (!(await exists(p))) {
    return Response.json({ error: "Codex not built yet." }, { status: 404 });
  }
  const markdown = await readText(p);
  const stat = await fs.stat(p);
  return Response.json({ markdown, updatedAt: stat.mtime.toISOString() });
}
