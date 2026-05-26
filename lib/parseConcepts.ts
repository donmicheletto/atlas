import { parseFrontmatter } from "@/lib/frontmatter";

export type Concept = {
  number: number;
  title: string;
  strategicBet: string;
  hook: string;
  format: string;
  visualDirection: string;
  copyDirection: string;
  whyUnrepurposable: string;
  fullText: string;
};

// Each entry is [canonicalField, regex matching the label start (with optional
// formatting variation: bold required, colon required, case-insensitive)].
// The header-only boundary entries (no matching Concept field) exist so the
// extractor stops at structured blocks added by the tier-aware prompt
// (Stage/Segment/Mechanism inline header, Codex anchors, Concept fidelity,
// Compliance) instead of absorbing them into an adjacent field.
const LABEL_PATTERNS: Array<[keyof Concept | null, RegExp]> = [
  [null, /\*\*stage\s*:?\*\*/i],
  [null, /\*\*segment\s*:?\*\*/i],
  [null, /\*\*mechanism\s*:?\*\*/i],
  [null, /\*\*codex\s+anchors\s*:?\*\*/i],
  ["strategicBet", /\*\*strategic\s+bet\s*:?\*\*/i],
  ["hook", /\*\*hook\s*:?\*\*/i],
  ["format", /\*\*format\s*:?\*\*/i],
  ["visualDirection", /\*\*visual\s+direction\s*:?\*\*/i],
  ["copyDirection", /\*\*copy\s+direction\s*:?\*\*/i],
  [null, /\*\*concept\s+fidelity\s*:?\*\*/i],
  [null, /\*\*compliance\s*:?\*\*/i],
  ["whyUnrepurposable", /\*\*why\s+this\s+is\s+unrepurposable\s*:?\*\*/i],
];

function patternFor(field: keyof Concept): RegExp {
  const entry = LABEL_PATTERNS.find(([f]) => f === field);
  if (!entry) throw new Error(`No label pattern for field "${field}"`);
  return entry[1];
}

const CONCEPT_HEADER = /^##\s+Concept\s+(\d+)\s*:?\s*(.*?)\s*$/im;

function stripLeadingPunctuation(s: string): string {
  return s.replace(/^[\s:\-—]+/, "").trim();
}

function extractField(block: string, label: RegExp): string {
  const labelMatch = label.exec(block);
  if (!labelMatch) return "";
  const start = labelMatch.index + labelMatch[0].length;
  // Find the earliest occurrence of any OTHER label after `start`.
  let end = block.length;
  for (const [, pattern] of LABEL_PATTERNS) {
    pattern.lastIndex = 0;
    const search = pattern.exec(block.slice(start));
    if (search) {
      const candidate = start + search.index;
      if (candidate < end) end = candidate;
    }
  }
  return stripLeadingPunctuation(block.slice(start, end));
}

export function stripCodexFrontmatter(markdown: string): {
  meta: Record<string, string>;
  body: string;
} {
  return parseFrontmatter(markdown);
}

export function parseConcepts(markdown: string): Concept[] {
  const { body } = parseFrontmatter(markdown);

  // Split body into chunks at each "## Concept N: <title>" boundary.
  const headerRe = /^##\s+Concept\s+(\d+)\s*:?\s*([^\n]*)$/gim;
  const matches: Array<{ index: number; number: number; title: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = headerRe.exec(body)) !== null) {
    matches.push({
      index: m.index,
      number: Number(m[1]),
      title: m[2].trim(),
    });
  }

  const concepts: Concept[] = [];
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : body.length;
    const fullText = body.slice(start, end).trim();

    // Block content starts after the header line.
    const headerLineEnd = fullText.indexOf("\n");
    const block =
      headerLineEnd === -1 ? "" : fullText.slice(headerLineEnd + 1);

    const concept: Concept = {
      number: matches[i].number,
      title: matches[i].title || `Concept ${matches[i].number}`,
      strategicBet: extractField(block, patternFor("strategicBet")),
      hook: extractField(block, patternFor("hook")),
      format: extractField(block, patternFor("format")),
      visualDirection: extractField(block, patternFor("visualDirection")),
      copyDirection: extractField(block, patternFor("copyDirection")),
      whyUnrepurposable: extractField(block, patternFor("whyUnrepurposable")),
      fullText,
    };
    concepts.push(concept);
  }

  return concepts;
}

// Convenience export so the page can probe whether a stream has produced
// at least one parseable concept yet.
export function hasAnyConcept(markdown: string): boolean {
  return CONCEPT_HEADER.test(markdown);
}
