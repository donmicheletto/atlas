const encoder = new TextEncoder();

export const SSE_HEADERS = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

export type SseEvent = { type: string } & Record<string, unknown>;

export function writeEvent(
  controller: ReadableStreamDefaultController<Uint8Array>,
  event: SseEvent,
): void {
  const line = `data: ${JSON.stringify(event)}\n\n`;
  try {
    controller.enqueue(encoder.encode(line));
  } catch (err) {
    if (isControllerClosedError(err)) {
      console.warn(
        `[sse] dropped event after controller closed: type=${event.type}`,
      );
      return;
    }
    throw err;
  }
}

function isControllerClosedError(err: unknown): boolean {
  if (!(err instanceof TypeError)) return false;
  const code = (err as { code?: unknown }).code;
  if (code === "ERR_INVALID_STATE") return true;
  return /controller is already closed|invalid state/i.test(err.message);
}

export function sseResponse(
  produce: (
    controller: ReadableStreamDefaultController<Uint8Array>,
  ) => Promise<void>,
): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      void (async () => {
        try {
          await produce(controller);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          writeEvent(controller, { type: "error", message });
        } finally {
          try {
            controller.close();
          } catch {
            // controller may already be closed
          }
        }
      })();
    },
  });
  return new Response(stream, { headers: SSE_HEADERS });
}

export type ParsedSseLine =
  | { kind: "event"; data: unknown }
  | { kind: "skip" };

function parseDataBlock(block: string): unknown | undefined {
  const dataLines: string[] = [];
  for (const raw of block.split("\n")) {
    if (raw.startsWith("data: ")) dataLines.push(raw.slice(6));
    else if (raw.startsWith("data:")) dataLines.push(raw.slice(5));
  }
  if (dataLines.length === 0) return undefined;
  try {
    return JSON.parse(dataLines.join("\n"));
  } catch {
    return undefined;
  }
}

/**
 * Client-side consumer for streaming generation routes.
 *
 * Wraps readSseEvents with three behaviours every streaming component in
 * the app needs:
 *
 *   - stall detection — if no event arrives for `stallMs` (default 30 000 ms),
 *     `onStall` fires once. Useful for "build may have completed — refresh"
 *     prompts when the server hangs or the connection silently dies mid-build.
 *   - done tracking — returns `sawDoneEvent`. If the stream closes
 *     gracefully (reader returned done:true) but no `{ type: "done" }`
 *     event was ever seen, the caller should treat the completion as
 *     "silent": run the would-be done handler anyway (router.refresh or
 *     navigation), so the user doesn't stall on a "still building" UI.
 *   - signal awareness — checks `signal.aborted` between events; combined
 *     with passing the same signal to `fetch`, this stops the loop on
 *     component unmount or user cancellation.
 *
 * The "done" event is identified by `event.type === "done"` — every
 * streaming route in this app uses that contract.
 */
export async function consumeSse<T extends { type: string }>(
  body: ReadableStream<Uint8Array>,
  opts: {
    onEvent: (event: T) => void;
    onStall?: () => void;
    signal?: AbortSignal;
    stallMs?: number;
  },
): Promise<{ sawDoneEvent: boolean }> {
  const stallMs = opts.stallMs ?? 30_000;
  let sawDoneEvent = false;
  let stallTimer: ReturnType<typeof setTimeout> | null = null;
  let stallFired = false;

  const armStall = () => {
    if (stallTimer) clearTimeout(stallTimer);
    if (stallFired || !opts.onStall) return;
    stallTimer = setTimeout(() => {
      stallFired = true;
      opts.onStall?.();
    }, stallMs);
  };

  armStall();

  try {
    for await (const raw of readSseEvents(body)) {
      if (opts.signal?.aborted) break;
      if (!raw || typeof raw !== "object" || !("type" in raw)) continue;
      armStall();
      const event = raw as T;
      if (event.type === "done") sawDoneEvent = true;
      opts.onEvent(event);
    }
  } finally {
    if (stallTimer) clearTimeout(stallTimer);
  }

  return { sawDoneEvent };
}

export async function* readSseEvents(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<unknown, void, void> {
  const decoder = new TextDecoder();
  const reader = body.getReader();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) {
        // Flush any bytes the TextDecoder still holds from the last chunk.
        // Without this, the final event can be partially eaten if it
        // happened to straddle the very last decode boundary.
        buffer += decoder.decode();
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const parsed = parseDataBlock(block);
        if (parsed !== undefined) yield parsed;
      }
    }
    // The server's writeEvent always ends events with \n\n, but if the
    // connection drops or buffering swallows the trailing newlines, the
    // final event can land in `buffer` without its terminator. Parse it
    // anyway so a completion event that arrived right before close still
    // reaches the consumer.
    if (buffer.trim()) {
      const parsed = parseDataBlock(buffer);
      if (parsed !== undefined) yield parsed;
    }
  } finally {
    reader.releaseLock();
  }
}
