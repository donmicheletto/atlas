import type { NextRequest } from "next/server";
import { slugify } from "@/lib/slugify";
import {
  brandDir,
  exists,
  initBrand,
  listBrands,
} from "@/lib/storage";
import type { Brand } from "@/lib/types";

export async function GET() {
  const brands = await listBrands();
  return Response.json({ brands });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Body must be valid JSON." },
      { status: 400 },
    );
  }
  if (
    !body ||
    typeof body !== "object" ||
    typeof (body as { name?: unknown }).name !== "string"
  ) {
    return Response.json(
      { error: 'Body must include { "name": string }.' },
      { status: 400 },
    );
  }
  const name = (body as { name: string }).name.trim();
  if (!name) {
    return Response.json(
      { error: "Brand name can't be empty." },
      { status: 400 },
    );
  }

  let slug: string;
  try {
    slug = slugify(name);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }

  if (await exists(brandDir(slug))) {
    return Response.json(
      { error: `A brand with slug "${slug}" already exists.` },
      { status: 409 },
    );
  }

  const brand: Brand = {
    name,
    slug,
    createdAt: new Date().toISOString(),
  };
  await initBrand(brand);

  return Response.json({ brand }, { status: 201 });
}
