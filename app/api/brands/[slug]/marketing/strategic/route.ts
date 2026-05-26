import type { NextRequest } from "next/server";
import {
  generateStrategicPlan,
  type Timeframe,
} from "@/lib/generate/strategicPlan";
import { sseResponse, writeEvent } from "@/lib/sse";
import { readMeta } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_TIMEFRAMES: readonly Timeframe[] = ["quarter", "6_months", "year"];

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
    timeframe?: unknown;
    focus_notes?: unknown;
    model?: unknown;
  };
  if (
    typeof obj.timeframe !== "string" ||
    !VALID_TIMEFRAMES.includes(obj.timeframe as Timeframe)
  ) {
    return Response.json(
      {
        error: `Body must include { "timeframe": "quarter" | "6_months" | "year" }.`,
      },
      { status: 400 },
    );
  }
  const focus_notes =
    typeof obj.focus_notes === "string" ? obj.focus_notes : "";
  const model =
    typeof obj.model === "string" && obj.model ? obj.model : undefined;

  return sseResponse(async (controller) => {
    for await (const event of generateStrategicPlan({
      slug,
      timeframe: obj.timeframe as Timeframe,
      focus_notes,
      model,
    })) {
      writeEvent(controller, event);
    }
  });
}
