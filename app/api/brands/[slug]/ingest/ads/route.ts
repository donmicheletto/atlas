import path from "node:path";
import type { NextRequest } from "next/server";
import {
  ingestAdsFromScreenshots,
  ingestAdsFromUrl,
  type IngestImageInput,
} from "@/lib/ingest/metaAds";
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

  const contentType = (request.headers.get("content-type") || "").toLowerCase();

  if (contentType.startsWith("application/json")) {
    return handleUrlMode(request, slug);
  }
  if (contentType.startsWith("multipart/form-data")) {
    return handleScreenshotsMode(request, slug);
  }
  return Response.json(
    {
      error:
        'Content-Type must be application/json (URL mode) or multipart/form-data (screenshots mode).',
    },
    { status: 400 },
  );
}

async function handleUrlMode(request: NextRequest, slug: string): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Body must be valid JSON." },
      { status: 400 },
    );
  }
  const rawUrl =
    body && typeof body === "object" && "url" in body
      ? (body as { url: unknown }).url
      : undefined;
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return Response.json(
      { error: 'Body must include { "url": string }.' },
      { status: 400 },
    );
  }

  let normalized: string;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return Response.json(
        { error: "URL must use http or https." },
        { status: 400 },
      );
    }
    normalized = parsed.toString();
  } catch {
    return Response.json(
      { error: `Not a valid URL: "${rawUrl}".` },
      { status: 400 },
    );
  }

  try {
    const output = await ingestAdsFromUrl({ slug, url: normalized });
    return Response.json({
      status: "done",
      result: output.result,
      warning: output.warning,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 502 });
  }
}

async function handleScreenshotsMode(
  request: NextRequest,
  slug: string,
): Promise<Response> {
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
    for await (const event of ingestAdsFromScreenshots({ slug, files })) {
      writeEvent(controller, event);
    }
  });
}
