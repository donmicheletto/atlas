import { readFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import type {
  ContentBlockParam,
  TextBlockParam,
  ImageBlockParam,
  DocumentBlockParam,
  MessageParam,
} from "@anthropic-ai/sdk/resources/messages";

// Base default for any Claude call without an explicit model. Used by ingest
// routes (which call `call()` without specifying a model) and as the fallback
// for the per-route generator/synthesizer constants below.
export const ATLAS_MODEL =
  process.env.ATLAS_MODEL ??
  process.env.BRANDBIBLE_MODEL ??
  "claude-sonnet-4-6";

// Codex synthesis stays on Opus by default — multi-source synthesis is the
// highest-stakes step. Override with ATLAS_CODEX_MODEL to downgrade.
export const CODEX_MODEL =
  process.env.ATLAS_CODEX_MODEL ?? "claude-opus-4-7";

export const CONCEPTS_MODEL =
  process.env.ATLAS_CONCEPTS_MODEL ?? ATLAS_MODEL;

export const DECKS_MODEL =
  process.env.ATLAS_DECKS_MODEL ?? ATLAS_MODEL;

export const MARKETING_MODEL =
  process.env.ATLAS_MARKETING_MODEL ?? ATLAS_MODEL;

// Internal default for `call`/`callStream` when no model is supplied.
export const DEFAULT_MODEL = ATLAS_MODEL;

let _client: Anthropic | null = null;

export function getClient(): Anthropic {
  if (_client) return _client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local at the project root.",
    );
  }
  _client = new Anthropic({ apiKey });
  return _client;
}

export function textBlock(text: string): TextBlockParam {
  return { type: "text", text };
}

export type ImageMediaType =
  | "image/jpeg"
  | "image/png"
  | "image/gif"
  | "image/webp";

export function imageMediaTypeFromExt(filename: string): ImageMediaType {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".gif":
      return "image/gif";
    case ".webp":
      return "image/webp";
    default:
      throw new Error(
        `Unsupported image extension "${ext}" for file ${filename}. Supported: .jpg, .jpeg, .png, .gif, .webp`,
      );
  }
}

export function imageBlock(filepath: string): ImageBlockParam {
  return imageBlockFromBuffer(
    readFileSync(filepath),
    imageMediaTypeFromExt(filepath),
  );
}

export function imageBlockFromBuffer(
  buffer: Buffer,
  mediaType: ImageMediaType,
): ImageBlockParam {
  return {
    type: "image",
    source: {
      type: "base64",
      media_type: mediaType,
      data: buffer.toString("base64"),
    },
  };
}

export function pdfBlock(filepath: string): DocumentBlockParam {
  return pdfBlockFromBuffer(readFileSync(filepath));
}

export function pdfBlockFromBuffer(buffer: Buffer): DocumentBlockParam {
  return {
    type: "document",
    source: {
      type: "base64",
      media_type: "application/pdf",
      data: buffer.toString("base64"),
    },
  };
}

export type UserContent = string | ContentBlockParam | ContentBlockParam[];

function toContentBlocks(userContent: UserContent): ContentBlockParam[] {
  if (typeof userContent === "string") return [textBlock(userContent)];
  if (Array.isArray(userContent)) return userContent;
  return [userContent];
}

function joinText(
  content: Anthropic.Messages.Message["content"],
): string {
  return content
    .filter((b): b is Anthropic.Messages.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

export type CallArgs = {
  system: string;
  userContent: UserContent;
  model?: string;
  maxTokens?: number;
  tag?: string;
};

export async function call({
  system,
  userContent,
  model = DEFAULT_MODEL,
  maxTokens = 4096,
  tag = "anthropic",
}: CallArgs): Promise<string> {
  const messages: MessageParam[] = [
    { role: "user", content: toContentBlocks(userContent) },
  ];
  console.log(`[${tag}] call model=${model}`);
  const response = await getClient().messages.create({
    model,
    max_tokens: maxTokens,
    system,
    messages,
  });
  console.log(
    `[${tag}] stop_reason: ${response.stop_reason}, output_tokens: ${response.usage.output_tokens}`,
  );
  return joinText(response.content);
}

export async function callLong({
  system,
  userContent,
  model = DEFAULT_MODEL,
  maxTokens = 16384,
}: CallArgs): Promise<string> {
  return call({ system, userContent, model, maxTokens });
}

export type CallStreamResult = {
  chunks: AsyncGenerator<string, void, void>;
  full: () => Promise<string>;
};

export function callStream({
  system,
  userContent,
  model = DEFAULT_MODEL,
  maxTokens = 8192,
  tag = "anthropic",
}: CallArgs): CallStreamResult {
  const messages: MessageParam[] = [
    { role: "user", content: toContentBlocks(userContent) },
  ];
  console.log(`[${tag}] callStream model=${model}`);
  const stream = getClient().messages.stream({
    model,
    max_tokens: maxTokens,
    system,
    messages,
  });

  // Capture stop_reason + output_tokens from the same iteration the caller
  // consumes, rather than via a parallel stream.finalMessage() promise. The
  // SDK attaches its asyncIterator listeners lazily (MessageStream.js
  // Symbol.asyncIterator); a parallel finalMessage() races the iterator's
  // 'end' listener and can leave the chunks generator hanging on streams
  // that take >1min, producing the "Codex completed server-side but client
  // never sees done" bug.
  async function* chunks(): AsyncGenerator<string, void, void> {
    let stopReason: string | null = null;
    let outputTokens: number | undefined;
    try {
      for await (const event of stream) {
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          yield event.delta.text;
        } else if (event.type === "message_delta") {
          stopReason = event.delta.stop_reason ?? stopReason;
          outputTokens = event.usage?.output_tokens ?? outputTokens;
        }
      }
    } finally {
      console.log(
        `[${tag}] stop_reason: ${stopReason ?? "unknown"}, output_tokens: ${outputTokens ?? "unknown"}`,
      );
    }
  }

  return {
    chunks: chunks(),
    full: async () => {
      const message = await stream.finalMessage();
      return joinText(message.content);
    },
  };
}

export function extractJson<T = unknown>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    const inner = fenced[1].trim();
    try {
      return JSON.parse(inner) as T;
    } catch {
      // fall through to other strategies
    }
  }

  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      // fall through
    }
  }

  const balanced = findBalancedJson(text);
  if (balanced) {
    try {
      return JSON.parse(balanced) as T;
    } catch {
      // fall through
    }
  }

  throw new Error(
    `extractJson: could not parse JSON from model output. First 200 chars: ${text.slice(0, 200)}`,
  );
}

function findBalancedJson(text: string): string | null {
  const first = (() => {
    const obj = text.indexOf("{");
    const arr = text.indexOf("[");
    if (obj === -1) return arr;
    if (arr === -1) return obj;
    return Math.min(obj, arr);
  })();
  if (first === -1) return null;

  const opener = text[first];
  const closer = opener === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = first; i < text.length; i++) {
    const ch = text[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === opener) depth++;
    else if (ch === closer) {
      depth--;
      if (depth === 0) return text.slice(first, i + 1);
    }
  }
  return null;
}
