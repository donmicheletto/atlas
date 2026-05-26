import type { NextRequest } from "next/server";
import { readEnvFile, updateEnvFile, maskKey } from "@/lib/envFile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MODEL_KEYS = [
  "ATLAS_MODEL",
  "ATLAS_CODEX_MODEL",
  "ATLAS_CONCEPTS_MODEL",
  "ATLAS_DECKS_MODEL",
  "ATLAS_MARKETING_MODEL",
] as const;

export async function GET() {
  const env = await readEnvFile();
  const apiKey = env.ANTHROPIC_API_KEY ?? "";
  const models: Record<string, string> = {};
  for (const key of MODEL_KEYS) {
    models[key] = env[key] ?? "";
  }
  return Response.json({
    hasApiKey: apiKey.length > 0,
    apiKeyMasked: maskKey(apiKey),
    models,
  });
}

export async function PATCH(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Body must be an object." }, { status: 400 });
  }

  const obj = body as {
    apiKey?: unknown;
    models?: unknown;
  };

  const updates: Record<string, string | null> = {};

  if (obj.apiKey !== undefined) {
    if (obj.apiKey === null || obj.apiKey === "") {
      updates.ANTHROPIC_API_KEY = null;
    } else if (typeof obj.apiKey === "string") {
      const trimmed = obj.apiKey.trim();
      if (!trimmed.startsWith("sk-")) {
        return Response.json(
          { error: "API key should start with sk-." },
          { status: 400 },
        );
      }
      updates.ANTHROPIC_API_KEY = trimmed;
    } else {
      return Response.json(
        { error: "apiKey must be a string or null." },
        { status: 400 },
      );
    }
  }

  if (obj.models !== undefined) {
    if (!obj.models || typeof obj.models !== "object") {
      return Response.json(
        { error: "models must be an object." },
        { status: 400 },
      );
    }
    const incoming = obj.models as Record<string, unknown>;
    for (const key of MODEL_KEYS) {
      if (!(key in incoming)) continue;
      const raw = incoming[key];
      if (raw === null || raw === "") {
        updates[key] = null;
      } else if (typeof raw === "string") {
        updates[key] = raw.trim();
      } else {
        return Response.json(
          { error: `${key} must be a string or null.` },
          { status: 400 },
        );
      }
    }
  }

  await updateEnvFile(updates);
  return Response.json({ ok: true });
}

// The new home page's Step 00 setup posts to /api/settings; the body
// shape is identical to PATCH so we alias.
export const POST = PATCH;
