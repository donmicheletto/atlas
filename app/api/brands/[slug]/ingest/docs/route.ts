import type { NextRequest } from "next/server";
import {
  ingestBrandDocs,
  type IngestFileInput,
} from "@/lib/ingest/brandDocs";
import { sseResponse, writeEvent } from "@/lib/sse";
import { readMeta } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  const files: IngestFileInput[] = [];
  for (const entry of entries) {
    if (typeof entry === "string") continue;
    const buffer = Buffer.from(await entry.arrayBuffer());
    files.push({ name: entry.name, data: buffer });
  }

  if (files.length === 0) {
    return Response.json(
      { error: 'No files received. Append files under the "files" field.' },
      { status: 400 },
    );
  }

  return sseResponse(async (controller) => {
    for await (const event of ingestBrandDocs({ slug, files })) {
      writeEvent(controller, event);
    }
  });
}
