import type { NextRequest } from "next/server";
import { ingestWebsite } from "@/lib/ingest/website";
import { readMeta } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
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
    let hostname: string;
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return Response.json(
          { error: "URL must use http or https." },
          { status: 400 },
        );
      }
      normalized = parsed.toString();
      hostname = parsed.hostname;
    } catch {
      return Response.json(
        { error: `Not a valid URL: "${rawUrl}".` },
        { status: 400 },
      );
    }

    try {
      const output = await ingestWebsite({ slug, url: normalized });
      return Response.json({
        status: "done",
        result: output.result,
        warning: output.warning,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      // undici surfaces DNS/connect failures as a bare "fetch failed" — translate to a hostname-aware diagnostic per PLAN.md §10 #5.
      const friendly =
        message === "fetch failed"
          ? `Couldn't reach ${hostname}. Check the URL?`
          : message;
      return Response.json({ error: friendly }, { status: 502 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json(
      { error: `Unexpected server error: ${message}` },
      { status: 500 },
    );
  }
}
