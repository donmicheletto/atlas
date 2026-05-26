import type { NextRequest } from "next/server";
import { generateLaunchCampaign } from "@/lib/generate/launchCampaign";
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
    what_launching?: unknown;
    launch_date?: unknown;
    additional_context?: unknown;
    model?: unknown;
  };
  if (typeof obj.what_launching !== "string" || !obj.what_launching.trim()) {
    return Response.json(
      { error: 'Body must include { "what_launching": non-empty string }.' },
      { status: 400 },
    );
  }
  const launch_date =
    typeof obj.launch_date === "string" ? obj.launch_date : "";
  const additional_context =
    typeof obj.additional_context === "string" ? obj.additional_context : "";
  const model =
    typeof obj.model === "string" && obj.model ? obj.model : undefined;

  return sseResponse(async (controller) => {
    for await (const event of generateLaunchCampaign({
      slug,
      what_launching: obj.what_launching as string,
      launch_date,
      additional_context,
      model,
    })) {
      writeEvent(controller, event);
    }
  });
}
