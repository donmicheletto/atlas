import { promises as fs } from "node:fs";
import path from "node:path";
import type { Brand } from "@/lib/types";

export function dataDir(): string {
  return process.env.ATLAS_DATA_DIR ?? path.join(process.cwd(), "data");
}

export function brandsDir(): string {
  return path.join(dataDir(), "brands");
}

export function brandDir(slug: string): string {
  return path.join(brandsDir(), slug);
}

export function rawDir(slug: string): string {
  return path.join(brandDir(slug), "raw");
}

export function outputsDir(slug: string): string {
  return path.join(brandDir(slug), "outputs");
}

export function metaPath(slug: string): string {
  return path.join(brandDir(slug), "meta.json");
}

export function rawPath(slug: string, key: string): string {
  return path.join(rawDir(slug), `${key}.json`);
}

export function codexMdPath(slug: string): string {
  return path.join(brandDir(slug), "codex.md");
}

export function codexJsonPath(slug: string): string {
  return path.join(brandDir(slug), "codex.json");
}

export function outputPath(slug: string, filename: string): string {
  return path.join(outputsDir(slug), filename);
}

export function trashDir(): string {
  return path.join(dataDir(), ".trash");
}

async function ensureDir(p: string): Promise<void> {
  await fs.mkdir(p, { recursive: true });
}

export async function exists(p: string): Promise<boolean> {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

export async function writeJson(filePath: string, data: unknown): Promise<void> {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

export async function readJson<T = unknown>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

export async function writeText(filePath: string, text: string): Promise<void> {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, text, "utf8");
}

export async function readText(filePath: string): Promise<string> {
  return fs.readFile(filePath, "utf8");
}

export async function writeRaw(
  slug: string,
  key: string,
  data: unknown,
): Promise<void> {
  await writeJson(rawPath(slug, key), data);
}

export async function readRaw<T = unknown>(
  slug: string,
  key: string,
): Promise<T | null> {
  const p = rawPath(slug, key);
  if (!(await exists(p))) return null;
  return readJson<T>(p);
}

export async function allRaw(
  slug: string,
): Promise<Record<string, unknown>> {
  const dir = rawDir(slug);
  if (!(await exists(dir))) return {};
  const entries = await fs.readdir(dir);
  const out: Record<string, unknown> = {};
  for (const entry of entries) {
    if (!entry.endsWith(".json")) continue;
    const key = entry.slice(0, -".json".length);
    out[key] = await readJson(path.join(dir, entry));
  }
  return out;
}

export async function initBrand(brand: Brand): Promise<void> {
  await ensureDir(rawDir(brand.slug));
  await ensureDir(outputsDir(brand.slug));
  await writeJson(metaPath(brand.slug), brand);
}

export async function readMeta(slug: string): Promise<Brand | null> {
  const p = metaPath(slug);
  if (!(await exists(p))) return null;
  try {
    return await readJson<Brand>(p);
  } catch {
    return null;
  }
}

export async function listBrandSlugs(): Promise<string[]> {
  const dir = brandsDir();
  if (!(await exists(dir))) return [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => e.name)
    .sort();
}

export async function listBrands(): Promise<Brand[]> {
  const slugs = await listBrandSlugs();
  const brands: Brand[] = [];
  for (const slug of slugs) {
    const meta = await readMeta(slug);
    if (meta) brands.push(meta);
  }
  return brands;
}

export async function moveBrandToTrash(slug: string): Promise<string> {
  const src = brandDir(slug);
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const dest = path.join(trashDir(), `${slug}-${ts}`);
  await ensureDir(trashDir());
  await fs.rename(src, dest);
  return dest;
}
