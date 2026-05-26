#!/usr/bin/env node
// Copies fixtures/demo/ → data/brands/demo/, replacing any existing demo brand.
// Run via `npm run seed-demo`.

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const src = path.join(repoRoot, "fixtures", "demo");
const dst = path.join(repoRoot, "data", "brands", "demo");

async function rmIfExists(p) {
  await fs.rm(p, { recursive: true, force: true });
}

async function copyTree(from, to) {
  await fs.mkdir(to, { recursive: true });
  const entries = await fs.readdir(from, { withFileTypes: true });
  for (const entry of entries) {
    const sub = path.join(from, entry.name);
    const tgt = path.join(to, entry.name);
    if (entry.isDirectory()) {
      await copyTree(sub, tgt);
    } else if (entry.isFile()) {
      await fs.copyFile(sub, tgt);
    }
  }
}

async function main() {
  try {
    await fs.access(src);
  } catch {
    console.error(`fixtures/demo not found at ${src}`);
    process.exit(1);
  }
  await rmIfExists(dst);
  await copyTree(src, dst);
  // Ensure outputs/ exists even if there are no committed outputs yet.
  await fs.mkdir(path.join(dst, "outputs"), { recursive: true });
  console.log(`seeded demo brand → ${path.relative(repoRoot, dst)}`);
}

await main();
