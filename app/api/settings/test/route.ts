import type { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Test the supplied Anthropic API key with the smallest possible call:
// one Haiku message with max_tokens=1. ~$0.0003 per check.
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  const obj = body as { apiKey?: unknown };
  const apiKey =
    typeof obj.apiKey === "string" && obj.apiKey.trim()
      ? obj.apiKey.trim()
      : process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { ok: false, message: "No API key supplied and none in env." },
      { status: 400 },
    );
  }

  try {
    const client = new Anthropic({ apiKey });
    const res = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1,
      messages: [{ role: "user", content: "Hi" }],
    });
    return Response.json({
      ok: true,
      model: res.model,
      stopReason: res.stop_reason,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ ok: false, message }, { status: 200 });
  }
}
