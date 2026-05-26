import type { NextRequest } from "next/server";
import { generateConcepts } from "@/lib/generate/concepts";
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Body must be valid JSON." },
      { status: 400 },
    );
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Body must be an object." }, { status: 400 });
  }

  const obj = body as { count?: unknown; focus?: unknown; model?: unknown };
  const count =
    typeof obj.count === "number" && Number.isFinite(obj.count) ? obj.count : 6;
  if (count < 1 || count > 10) {
    return Response.json(
      { error: "count must be between 1 and 10." },
      { status: 400 },
    );
  }
  const focus = typeof obj.focus === "string" ? obj.focus : "";
  const model = typeof obj.model === "string" && obj.model ? obj.model : undefined;

  return sseResponse(async (controller) => {
    for await (const event of generateConcepts({ slug, count, focus, model })) {
      writeEvent(controller, event);
    }
  });
}
