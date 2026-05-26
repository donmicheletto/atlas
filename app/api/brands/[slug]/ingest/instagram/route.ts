import path from "node:path";
import type { NextRequest } from "next/server";
import {
  ingestInstagram,
  type IngestImageInput,
} from "@/lib/ingest/instagram";
import { sseResponse, writeEvent } from "@/lib/sse";
import { readMeta } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
]);

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const brand = await readMeta(slug);
  if (!brand) {
    return Response.json({ error: "Brand not found." }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json(
      { error: `Could not parse multipart body: ${message}` },
      { status: 400 },
    );
  }

  const entries = formData.getAll("files");
  const files: IngestImageInput[] = [];
  for (const entry of entries) {
    if (typeof entry === "string") continue;
    const ext = path.extname(entry.name).toLowerCase();
    const mime = (entry.type || "").toLowerCase();
    if (!ALLOWED_EXTS.has(ext) && !ALLOWED_MIME.has(mime)) {
      return Response.json(
        {
          error: `"${entry.name}" is not a supported image. Allowed: .jpg, .jpeg, .png, .gif, .webp.`,
        },
        { status: 400 },
      );
    }
    const buffer = Buffer.from(await entry.arrayBuffer());
    files.push({ name: entry.name, data: buffer });
  }

  if (files.length === 0) {
    return Response.json(
      { error: 'No files received. Append images under the "files" field.' },
      { status: 400 },
    );
  }

  return sseResponse(async (controller) => {
    for await (const event of ingestInstagram({ slug, files })) {
      writeEvent(controller, event);
    }
  });
}
