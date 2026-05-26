// Calibrated rough cost estimates per ingest action, in USD, based on
// observed token usage during phases 5–11 with claude-opus-4-7. These are
// intentionally conservative — we'd rather warn slightly high than surprise.
// Refine over time as more real usage data shows up.

export const COST_PER_PDF = 0.04;
export const COST_PER_BRAND_DOC_IMAGE = 0.02;
export const COST_PER_INSTAGRAM_IMAGE = 0.03;
export const COST_PER_META_AD_SCREENSHOT = 0.05;

export const COST_PREVIEW_THRESHOLD = 0.5;

// Rough per-call estimate for a Marketing generation on Opus (8k output
// + codex + prompt as input). Sonnet calls land under the threshold so
// they don't trigger the preview at all.
export const COST_MARKETING_OPUS_CALL = 1.0;

export function isOpusModel(model: string): boolean {
  return /opus/i.test(model);
}

export type FileCostInput = { name: string };

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

function ext(name: string): string {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
}

export function estimateBrandDocsCost(files: FileCostInput[]): number {
  let total = 0;
  for (const f of files) {
    const e = ext(f.name);
    if (e === ".pdf") total += COST_PER_PDF;
    else if (IMAGE_EXTS.has(e)) total += COST_PER_BRAND_DOC_IMAGE;
    else total += COST_PER_BRAND_DOC_IMAGE; // unknown → image-flat fallback
  }
  return total;
}

export function estimateInstagramCost(files: FileCostInput[]): number {
  return files.length * COST_PER_INSTAGRAM_IMAGE;
}

export function estimateMetaAdsScreenshotsCost(files: FileCostInput[]): number {
  return files.length * COST_PER_META_AD_SCREENSHOT;
}

export function formatCost(usd: number): string {
  if (usd < 1) return `$${usd.toFixed(2)}`;
  return `$${usd.toFixed(2)}`;
}
