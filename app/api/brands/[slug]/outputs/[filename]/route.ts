import type { NextRequest } from "next/server";
import { exists, outputPath, readMeta, readText } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string; filename: string }> },
) {
  const { slug, filename } = await params;
  const brand = await readMeta(slug);
  if (!brand) {
    return Response.json({ error: "Brand not found." }, { status: 404 });
  }
  if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return Response.json({ error: "Bad filename." }, { status: 400 });
  }
  const p = outputPath(slug, filename);
  if (!(await exists(p))) {
    return Response.json({ error: "Not found." }, { status: 404 });
  }
  const markdown = await readText(p);
  return Response.json({ markdown });
}
