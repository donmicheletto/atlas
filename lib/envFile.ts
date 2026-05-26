import { promises as fs } from "node:fs";
import path from "node:path";

const ENV_PATH = path.join(process.cwd(), ".env.local");

const ENV_KEY_RE = /^([A-Za-z_][A-Za-z0-9_]*)\s*=/;

export type EnvUpdates = Record<string, string | null>;

export async function readEnvFile(): Promise<Record<string, string>> {
  try {
    const raw = await fs.readFile(ENV_PATH, "utf8");
    const out: Record<string, string> = {};
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const m = line.match(ENV_KEY_RE);
      if (!m) continue;
      const key = m[1];
      let value = line.slice(m[0].length).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      out[key] = value;
    }
    return out;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw err;
  }
}

function quoteIfNeeded(value: string): string {
  if (/[\s#'"]/.test(value) || value === "") return `"${value.replace(/"/g, '\\"')}"`;
  return value;
}

// Update .env.local in place: for each key in updates, replace the existing
// line if present, else append at the end. A `null` value removes the key.
// Preserves comments, blank lines, and the order of unrelated keys.
export async function updateEnvFile(updates: EnvUpdates): Promise<void> {
  let existing = "";
  try {
    existing = await fs.readFile(ENV_PATH, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }

  const lines = existing.split(/\r?\n/);
  const seen = new Set<string>();
  const updated: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      updated.push(rawLine);
      continue;
    }
    const m = trimmed.match(ENV_KEY_RE);
    if (!m) {
      updated.push(rawLine);
      continue;
    }
    const key = m[1];
    if (key in updates) {
      seen.add(key);
      const value = updates[key];
      if (value === null) continue; // remove the line
      updated.push(`${key}=${quoteIfNeeded(value)}`);
    } else {
      updated.push(rawLine);
    }
  }

  // Append any keys not already in the file.
  const pending: string[] = [];
  for (const [key, value] of Object.entries(updates)) {
    if (seen.has(key) || value === null) continue;
    pending.push(`${key}=${quoteIfNeeded(value)}`);
  }
  if (pending.length > 0) {
    if (updated.length > 0 && updated[updated.length - 1].trim() !== "") {
      updated.push("");
    }
    updated.push(...pending);
  }

  let next = updated.join("\n");
  if (!next.endsWith("\n")) next += "\n";
  await fs.writeFile(ENV_PATH, next, "utf8");
}

export function maskKey(value: string | undefined): string {
  if (!value) return "";
  if (value.length <= 12) return "•".repeat(value.length);
  return `${value.slice(0, 7)}…${value.slice(-4)}`;
}
