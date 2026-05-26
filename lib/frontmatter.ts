export type FrontmatterValue = string | number | boolean | null;

function escapeYamlString(s: string): string {
  // Quote if it contains special characters or starts/ends suspicious chars.
  if (
    s === "" ||
    /[:#\n\r"'\\]/.test(s) ||
    /^[\s>|!&*?-]/.test(s) ||
    /^(true|false|null|yes|no)$/i.test(s) ||
    /^[+-]?\d+(\.\d+)?$/.test(s)
  ) {
    return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return s;
}

function renderValue(v: FrontmatterValue): string {
  if (v === null) return "null";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return escapeYamlString(v);
}

export function buildFrontmatter(
  fields: Record<string, FrontmatterValue>,
): string {
  const lines = ["---"];
  for (const [key, value] of Object.entries(fields)) {
    lines.push(`${key}: ${renderValue(value)}`);
  }
  lines.push("---");
  return lines.join("\n");
}

export type ParsedFrontmatter = {
  meta: Record<string, string>;
  body: string;
};

export function parseFrontmatter(text: string): ParsedFrontmatter {
  if (!text.startsWith("---")) return { meta: {}, body: text };
  const rest = text.slice(3);
  const endIdx = rest.indexOf("\n---");
  if (endIdx === -1) return { meta: {}, body: text };
  const head = rest.slice(0, endIdx).replace(/^\r?\n/, "");
  const body = rest.slice(endIdx + 4).replace(/^\r?\n/, "");
  const meta: Record<string, string> = {};
  for (const raw of head.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    let value = line.slice(colon + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value
        .slice(1, -1)
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, "\\");
    }
    meta[key] = value;
  }
  return { meta, body };
}
