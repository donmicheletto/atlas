import type { NextRequest } from "next/server";
import {
  brandDir,
  exists,
  metaPath,
  moveBrandToTrash,
  readMeta,
  writeJson,
} from "@/lib/storage";
import { buildBrandStatus } from "@/lib/brandStatus";
import type { Brand } from "@/lib/types";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const status = await buildBrandStatus(slug);
  if (!status) {
    return Response.json({ error: "Brand not found." }, { status: 404 });
  }
  return Response.json(status);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const meta = await readMeta(slug);
  if (!meta) {
    return Response.json({ error: "Brand not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Body must be an object." }, { status: 400 });
  }

  const obj = body as { name?: unknown; archived?: unknown };
  const next: Brand = { ...meta };

  if (obj.name !== undefined) {
    if (typeof obj.name !== "string" || !obj.name.trim()) {
      return Response.json(
        { error: "name must be a non-empty string." },
        { status: 400 },
      );
    }
    next.name = obj.name.trim();
  }
  if (obj.archived !== undefined) {
    if (typeof obj.archived !== "boolean") {
      return Response.json(
        { error: "archived must be a boolean." },
        { status: 400 },
      );
    }
    next.archived = obj.archived;
  }

  await writeJson(metaPath(slug), next);
  return Response.json({ brand: next });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!(await exists(brandDir(slug)))) {
    return Response.json({ error: "Brand not found." }, { status: 404 });
  }
  const trashedTo = await moveBrandToTrash(slug);
  return Response.json({ ok: true, trashedTo });
}
