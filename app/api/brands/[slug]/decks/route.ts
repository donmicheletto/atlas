import type { NextRequest } from "next/server";
import { generateDeck } from "@/lib/generate/decks";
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
  const obj = body as {
    conceptFile?: unknown;
    conceptN?: unknown;
    model?: unknown;
  };
  if (typeof obj.conceptFile !== "string" || !obj.conceptFile) {
    return Response.json(
      { error: 'Body must include { "conceptFile": string }.' },
      { status: 400 },
    );
  }
  if (typeof obj.conceptN !== "number" || !Number.isInteger(obj.conceptN)) {
    return Response.json(
      { error: 'Body must include { "conceptN": integer }.' },
      { status: 400 },
    );
  }
  const model =
    typeof obj.model === "string" && obj.model ? obj.model : undefined;

  return sseResponse(async (controller) => {
    for await (const event of generateDeck({
      slug,
      conceptFile: obj.conceptFile as string,
      conceptN: obj.conceptN as number,
      model,
    })) {
      writeEvent(controller, event);
    }
  });
}
