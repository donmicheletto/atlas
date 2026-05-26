import path from "node:path";
import {
  call,
  extractJson,
  imageBlockFromBuffer,
  imageMediaTypeFromExt,
  textBlock,
} from "@/lib/anthropic";
import { PROMPT_INSTAGRAM_SYSTEM } from "@/lib/prompts";
import { readRaw, writeRaw } from "@/lib/storage";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

export type IngestImageInput = {
  name: string;
  data: Buffer;
};

export type InstagramPost = {
  source: string;
  extracted: unknown;
};

export type InstagramResult = {
  ingestedAt: string;
  posts: InstagramPost[];
};

export type InstagramSummary = {
  total: number;
  byPostType: Record<string, number>;
  errors: number;
};

export type InstagramEvent =
  | {
      type: "start";
      total: number;
      alreadyDone: number;
      skipped: number;
    }
  | { type: "progress"; current: number; total: number; file: string }
  | {
      type: "file_done";
      current: number;
      total: number;
      file: string;
      postType: string;
    }
  | {
      type: "file_error";
      current: number;
      total: number;
      file: string;
      message: string;
    }
  | {
      type: "done";
      result: InstagramResult;
      summary: InstagramSummary;
    };

function ensureImage(filename: string): void {
  const ext = path.extname(filename).toLowerCase();
  if (!IMAGE_EXTS.has(ext)) {
    throw new Error(
      `"${filename}" is not a supported image (need .jpg, .jpeg, .png, .gif, .webp).`,
    );
  }
}

function summarize(posts: InstagramPost[]): InstagramSummary {
  const byPostType: Record<string, number> = {};
  let errors = 0;
  for (const p of posts) {
    const ex = p.extracted;
    if (ex && typeof ex === "object" && "error" in ex) {
      errors++;
      continue;
    }
    const t =
      ex && typeof ex === "object" && "post_type" in ex
        ? String((ex as { post_type: unknown }).post_type ?? "other")
        : "other";
    byPostType[t] = (byPostType[t] ?? 0) + 1;
  }
  return { total: posts.length, byPostType, errors };
}

export async function* ingestInstagram({
  slug,
  files,
}: {
  slug: string;
  files: IngestImageInput[];
}): AsyncGenerator<InstagramEvent, void, void> {
  const existing = await readRaw<InstagramResult>(slug, "instagram");
  const existingSources = new Set(
    existing?.posts?.map((p) => p.source) ?? [],
  );
  const posts: InstagramPost[] = existing?.posts ? [...existing.posts] : [];

  const toProcess = files.filter((f) => !existingSources.has(f.name));
  const skipped = files.length - toProcess.length;

  yield {
    type: "start",
    total: toProcess.length,
    alreadyDone: existingSources.size,
    skipped,
  };

  for (let i = 0; i < toProcess.length; i++) {
    const file = toProcess[i];
    const current = i + 1;
    yield { type: "progress", current, total: toProcess.length, file: file.name };

    try {
      ensureImage(file.name);
      const mediaType = imageMediaTypeFromExt(file.name);
      const text = await call({
        system: PROMPT_INSTAGRAM_SYSTEM,
        userContent: [
          imageBlockFromBuffer(file.data, mediaType),
          textBlock(
            `Source filename: ${file.name}. Analyze the Instagram screenshot per the system prompt and return JSON only.`,
          ),
        ],
        maxTokens: 8192,
        tag: "instagram-ingest",
      });
      const extracted = extractJson(text);
      posts.push({ source: file.name, extracted });
      await writeRaw(slug, "instagram", {
        ingestedAt: new Date().toISOString(),
        posts,
      } satisfies InstagramResult);
      const postType =
        extracted && typeof extracted === "object" && "post_type" in extracted
          ? String((extracted as { post_type: unknown }).post_type ?? "other")
          : "other";
      yield {
        type: "file_done",
        current,
        total: toProcess.length,
        file: file.name,
        postType,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      posts.push({ source: file.name, extracted: { error: message } });
      await writeRaw(slug, "instagram", {
        ingestedAt: new Date().toISOString(),
        posts,
      } satisfies InstagramResult);
      yield {
        type: "file_error",
        current,
        total: toProcess.length,
        file: file.name,
        message,
      };
    }
  }

  const result: InstagramResult = {
    ingestedAt: new Date().toISOString(),
    posts,
  };
  // ensure the latest summary timestamp is persisted even if zero files processed
  await writeRaw(slug, "instagram", result);
  yield {
    type: "done",
    result,
    summary: summarize(posts),
  };
}
