import path from "node:path";
import {
  call,
  extractJson,
  imageBlockFromBuffer,
  imageMediaTypeFromExt,
  pdfBlockFromBuffer,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_BRAND_DOCS_SYSTEM } from "@/lib/prompts";
import { writeRaw } from "@/lib/storage";
import type { ContentBlockParam } from "@anthropic-ai/sdk/resources/messages";

export type DocType = "pdf" | "image";

export type IngestFileInput = {
  name: string;
  data: Buffer;
};

export type DocumentResult = {
  source: string;
  type: DocType;
  extracted: unknown;
};

export type BrandDocsResult = {
  ingestedAt: string;
  documents: DocumentResult[];
};

export type BrandDocsEvent =
  | { type: "start"; total: number }
  | { type: "progress"; current: number; total: number; file: string }
  | {
      type: "file_done";
      current: number;
      total: number;
      file: string;
      docType: DocType;
    }
  | {
      type: "file_error";
      current: number;
      total: number;
      file: string;
      message: string;
    }
  | { type: "done"; result: BrandDocsResult };

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

function detectDocType(filename: string): DocType {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".pdf") return "pdf";
  if (IMAGE_EXTS.has(ext)) return "image";
  throw new Error(
    `Unsupported file "${filename}". Brand docs accepts .pdf, .jpg, .jpeg, .png, .gif, .webp.`,
  );
}

function buildContent(
  file: IngestFileInput,
  docType: DocType,
): ContentBlockParam[] {
  const fileBlock =
    docType === "pdf"
      ? pdfBlockFromBuffer(file.data)
      : imageBlockFromBuffer(file.data, imageMediaTypeFromExt(file.name));
  return [
    fileBlock,
    textBlock(
      `Source filename: ${file.name}. Extract the brand intelligence per the system prompt and return JSON only.`,
    ),
  ];
}

export async function* ingestBrandDocs({
  slug,
  files,
}: {
  slug: string;
  files: IngestFileInput[];
}): AsyncGenerator<BrandDocsEvent, void, void> {
  const total = files.length;
  yield { type: "start", total };

  const documents: DocumentResult[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const current = i + 1;
    yield { type: "progress", current, total, file: file.name };

    let docType: DocType;
    try {
      docType = detectDocType(file.name);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      documents.push({
        source: file.name,
        type: "image",
        extracted: { error: message },
      });
      yield { type: "file_error", current, total, file: file.name, message };
      continue;
    }

    try {
      const text = await call({
        system: PROMPT_BRAND_DOCS_SYSTEM,
        userContent: buildContent(file, docType),
        maxTokens: 4096,
      });
      const extracted = extractJson(text);
      documents.push({ source: file.name, type: docType, extracted });
      yield { type: "file_done", current, total, file: file.name, docType };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      documents.push({
        source: file.name,
        type: docType,
        extracted: { error: message },
      });
      yield { type: "file_error", current, total, file: file.name, message };
    }
  }

  const result: BrandDocsResult = {
    ingestedAt: new Date().toISOString(),
    documents,
  };
  await writeRaw(slug, "brand_docs", result);
  yield { type: "done", result };
}
