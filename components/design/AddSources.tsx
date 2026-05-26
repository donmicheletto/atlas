"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone, type Accept } from "react-dropzone";
import { Card } from "@/components/design/Card";
import { Button } from "@/components/design/Button";
import { consumeSse } from "@/lib/sse";

type Bucket = "docs" | "url" | "shot";
type ScreenshotChannel = "instagram" | "ads";

export type AddedSource = {
  id: string;
  type: "PDF" | "IMAGE" | "URL";
  title: string;
  meta: string;
};

type Props = {
  slug: string;
  /** Initial added sources to render (empty by default — the list
   *  tracks what was added during this session). */
  initialAdded?: AddedSource[];
  /** Notified whenever the added-source count changes. Modal footer
   *  uses this to drive the "Build the Codex from N sources" label. */
  onAddedChange?: (added: AddedSource[]) => void;
};

const DOC_ACCEPT: Accept = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/gif": [".gif"],
  "image/webp": [".webp"],
};

const IMAGE_ACCEPT: Accept = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/gif": [".gif"],
  "image/webp": [".webp"],
};

const BUCKETS: ReadonlyArray<{
  id: Bucket;
  label: string;
  hint: string;
  icon: React.ReactNode;
}> = [
  {
    id: "docs",
    label: "Upload files",
    hint: "PDFs, decks, transcripts, brand-pack images",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M4 5 h11 l5 5 v9 a1 1 0 0 1 -1 1 h-15 a1 1 0 0 1 -1 -1 v-13 a1 1 0 0 1 1 -1 z" />
        <path d="M15 5 v5 h5" />
      </svg>
    ),
  },
  {
    id: "url",
    label: "Paste a URL",
    hint: "Website crawl — atlas reads the home page",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle cx="12" cy="12" r="8" />
        <ellipse cx="12" cy="12" rx="3.5" ry="8" />
        <line x1="4" y1="12" x2="20" y2="12" />
      </svg>
    ),
  },
  {
    id: "shot",
    label: "Take a screenshot",
    hint: "Instagram posts or Meta ads",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="3" y="5" width="18" height="14" rx="1.5" />
        <circle cx="8.5" cy="10" r="1.4" />
        <path d="M3 17 l5 -5 l4 4 l3 -3 l6 6" />
      </svg>
    ),
  },
];

export function AddSources({
  slug,
  initialAdded = [],
  onAddedChange,
}: Props) {
  const [expanded, setExpanded] = useState<Bucket | null>(null);
  const [added, setAdded] = useState<AddedSource[]>(initialAdded);

  const onAddedChangeRef = useRef(onAddedChange);
  useEffect(() => {
    onAddedChangeRef.current = onAddedChange;
  }, [onAddedChange]);
  useEffect(() => {
    onAddedChangeRef.current?.(added);
  }, [added]);

  function pushAdded(item: AddedSource) {
    setAdded((prev) => [...prev, item]);
  }

  function removeAdded(id: string) {
    setAdded((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 14,
          marginBottom: added.length > 0 ? 28 : 0,
        }}
      >
        {BUCKETS.map((b) => (
          <BucketCard
            key={b.id}
            bucket={b}
            expanded={expanded === b.id}
            onClick={() => setExpanded((c) => (c === b.id ? null : b.id))}
          />
        ))}
      </div>

      {expanded === "docs" && (
        <DocsPanel
          slug={slug}
          onDone={(items) => {
            for (const item of items) pushAdded(item);
            setExpanded(null);
          }}
          onCancel={() => setExpanded(null)}
        />
      )}
      {expanded === "url" && (
        <UrlPanel
          slug={slug}
          onDone={(item) => {
            pushAdded(item);
            setExpanded(null);
          }}
          onCancel={() => setExpanded(null)}
        />
      )}
      {expanded === "shot" && (
        <ShotPanel
          slug={slug}
          onDone={(items) => {
            for (const item of items) pushAdded(item);
            setExpanded(null);
          }}
          onCancel={() => setExpanded(null)}
        />
      )}

      {added.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div
            className="micro"
            style={{ marginBottom: 12, fontWeight: 500 }}
          >
            Added · {added.length}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {added.map((s) => (
              <AddedRow key={s.id} source={s} onRemove={() => removeAdded(s.id)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ───── Bucket card ───────────────────────────────────────────────────

function BucketCard({
  bucket,
  expanded,
  onClick,
}: {
  bucket: (typeof BUCKETS)[number];
  expanded: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="card dashed"
      onClick={onClick}
      style={{
        padding: "24px 22px",
        textAlign: "left",
        cursor: "pointer",
        border: expanded
          ? "1.5px dashed var(--ink-1)"
          : "1.5px dashed var(--hairline)",
        background: expanded ? "#FFFFFF" : "transparent",
        transition: "all 180ms var(--ease)",
        boxShadow: expanded ? "var(--shadow-flat)" : "none",
      }}
    >
      <div style={{ color: "var(--ink-2)", marginBottom: 14 }}>{bucket.icon}</div>
      <div
        style={{
          fontSize: 17,
          fontWeight: 500,
          color: "var(--ink-1)",
          letterSpacing: "-0.012em",
          marginBottom: 4,
        }}
      >
        {bucket.label}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-3)" }}>{bucket.hint}</div>
    </button>
  );
}

// ───── Added row ─────────────────────────────────────────────────────

function AddedRow({
  source,
  onRemove,
}: {
  source: AddedSource;
  onRemove: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "12px 16px",
        background: "var(--surface)",
        border: "1px solid var(--hairline-soft)",
        borderRadius: 10,
      }}
    >
      <span
        className="mono"
        style={{
          fontSize: 11,
          letterSpacing: "0.04em",
          color: "var(--ink-2)",
          fontWeight: 500,
          background: "var(--base)",
          padding: "3px 8px",
          borderRadius: 4,
          border: "1px solid var(--hairline-soft)",
          textTransform: "uppercase",
          flexShrink: 0,
        }}
      >
        {source.type}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 15,
            color: "var(--ink-1)",
            letterSpacing: "-0.008em",
            fontWeight: 500,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {source.title}
        </div>
        <div
          className="mono"
          style={{
            fontSize: 11,
            color: "var(--ink-3)",
            marginTop: 2,
            letterSpacing: "-0.005em",
          }}
        >
          {source.meta}
        </div>
      </div>
      <button
        type="button"
        className="icon-btn"
        onClick={onRemove}
        title="Remove from this session"
        aria-label="Remove"
        style={{ width: 32, height: 32, flexShrink: 0 }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      </button>
    </div>
  );
}

// ───── Inline panel chrome ───────────────────────────────────────────

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card
      style={{
        padding: "24px 28px",
        marginTop: 14,
      }}
    >
      <div
        className="mono"
        style={{
          fontSize: 11,
          letterSpacing: "0.05em",
          color: "var(--ink-3)",
          textTransform: "uppercase",
          marginBottom: 14,
          fontWeight: 500,
        }}
      >
        {title}
      </div>
      {children}
    </Card>
  );
}

// ───── Docs panel ────────────────────────────────────────────────────

function DocsPanel({
  slug,
  onDone,
  onCancel,
}: {
  slug: string;
  onDone: (items: AddedSource[]) => void;
  onCancel: () => void;
}) {
  return (
    <Panel title="Upload files">
      <FilesIngest
        slug={slug}
        endpoint={`/api/brands/${slug}/ingest/docs`}
        accept={DOC_ACCEPT}
        promptLabel="Drop PDFs or images here, or click to choose"
        kindLabel={(file) =>
          file.name.toLowerCase().endsWith(".pdf") ? "PDF" : "IMAGE"
        }
        onCancel={onCancel}
        onDone={(files) => {
          onDone(
            files.map((f, i) => ({
              id: `docs-${Date.now()}-${i}`,
              type: f.name.toLowerCase().endsWith(".pdf") ? "PDF" : "IMAGE",
              title: f.name,
              meta: `${formatBytes(f.size)} · just now`,
            })),
          );
        }}
      />
    </Panel>
  );
}

// ───── URL panel ─────────────────────────────────────────────────────

function UrlPanel({
  slug,
  onDone,
  onCancel,
}: {
  slug: string;
  onDone: (item: AddedSource) => void;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function scrape() {
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Enter a URL first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/brands/${slug}/ingest/site`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await res.json()) as
        | { status: string; result?: { pageCount?: number }; warning?: string }
        | { error: string };
      if (!res.ok || !("status" in data)) {
        const message = "error" in data ? data.error : `Scrape failed (${res.status}).`;
        setError(message);
        return;
      }
      const hostname = (() => {
        try {
          return new URL(trimmed).hostname.replace(/^www\./, "");
        } catch {
          return trimmed;
        }
      })();
      const pageCount = data.result?.pageCount ?? 1;
      onDone({
        id: `url-${Date.now()}`,
        type: "URL",
        title: hostname,
        meta: `${pageCount} ${pageCount === 1 ? "page" : "pages"} crawled · just now`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Paste a URL">
      <input
        className="input-underline"
        type="url"
        placeholder="https://example.com"
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !busy) {
            e.preventDefault();
            scrape();
          }
        }}
        autoFocus
        disabled={busy}
      />
      <div
        className="row"
        style={{ marginTop: 20, gap: 14, alignItems: "center", flexWrap: "wrap" }}
      >
        <Button variant="coral" onClick={scrape} disabled={busy || !url.trim()}>
          {busy ? "Scraping…" : "Scrape"}
        </Button>
        <button
          type="button"
          className="btn ghost"
          onClick={onCancel}
          disabled={busy}
          style={{ height: 44, fontSize: 14, padding: "0 4px" }}
        >
          <span className="underline" style={{ borderColor: "var(--hairline)" }}>
            Cancel
          </span>
        </button>
        {busy && (
          <span
            className="mono"
            style={{ fontSize: 11, color: "var(--ink-3)", letterSpacing: "-0.005em" }}
          >
            Reading the page<span className="pulse-cursor" aria-hidden />
          </span>
        )}
      </div>
      {error && (
        <p
          className="ital"
          style={{
            fontSize: 14,
            color: "var(--coral-ink)",
            marginTop: 16,
            lineHeight: 1.5,
          }}
        >
          {error}
        </p>
      )}
    </Panel>
  );
}

// ───── Screenshot panel ──────────────────────────────────────────────

function ShotPanel({
  slug,
  onDone,
  onCancel,
}: {
  slug: string;
  onDone: (items: AddedSource[]) => void;
  onCancel: () => void;
}) {
  const [channel, setChannel] = useState<ScreenshotChannel>("instagram");
  const endpoint =
    channel === "instagram"
      ? `/api/brands/${slug}/ingest/instagram`
      : `/api/brands/${slug}/ingest/ads`;

  return (
    <Panel title="Take a screenshot">
      <div
        className="row"
        style={{ gap: 8, marginBottom: 18, flexWrap: "wrap" }}
      >
        <ChannelChip
          active={channel === "instagram"}
          onClick={() => setChannel("instagram")}
        >
          Instagram posts
        </ChannelChip>
        <ChannelChip
          active={channel === "ads"}
          onClick={() => setChannel("ads")}
        >
          Meta ads
        </ChannelChip>
      </div>
      <FilesIngest
        key={channel /* re-mount dropzone when the endpoint changes */}
        slug={slug}
        endpoint={endpoint}
        accept={IMAGE_ACCEPT}
        promptLabel={`Drop ${
          channel === "instagram" ? "Instagram" : "Meta ads"
        } screenshots, or click to choose`}
        kindLabel={() => "IMAGE"}
        onCancel={onCancel}
        onDone={(files) => {
          onDone(
            files.map((f, i) => ({
              id: `${channel}-${Date.now()}-${i}`,
              type: "IMAGE",
              title: f.name,
              meta: `${
                channel === "instagram" ? "Instagram" : "Meta ad"
              } · ${formatBytes(f.size)} · just now`,
            })),
          );
        }}
      />
    </Panel>
  );
}

function ChannelChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mono"
      style={{
        fontSize: 12,
        padding: "8px 14px",
        borderRadius: 10,
        border: active
          ? "1px solid var(--ink-1)"
          : "1px solid var(--hairline)",
        color: active ? "var(--ink-1)" : "var(--ink-2)",
        background: active ? "var(--surface)" : "transparent",
        cursor: "pointer",
        fontWeight: 500,
        letterSpacing: "-0.005em",
      }}
    >
      {children}
    </button>
  );
}

// ───── Shared files-ingest with progress ─────────────────────────────

type IngestEvent =
  | { type: "start"; total: number; [k: string]: unknown }
  | { type: "progress"; current: number; total: number; file: string }
  | { type: "file_done"; current: number; total: number; file: string; [k: string]: unknown }
  | { type: "file_error"; current: number; total: number; file: string; message: string }
  | { type: "done"; [k: string]: unknown }
  | { type: "error"; message: string };

function FilesIngest({
  endpoint,
  accept,
  promptLabel,
  onCancel,
  onDone,
}: {
  slug: string;
  endpoint: string;
  accept: Accept;
  promptLabel: string;
  kindLabel: (file: File) => "PDF" | "IMAGE";
  onCancel: () => void;
  onDone: (files: File[]) => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [phase, setPhase] = useState<"pick" | "uploading" | "error">("pick");
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
    file: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const aborterRef = useRef<AbortController | null>(null);
  useEffect(() => () => aborterRef.current?.abort(), []);

  const onDrop = useCallback((accepted: File[]) => {
    setFiles((prev) => [...prev, ...accepted]);
    setError(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    multiple: true,
    onDrop,
    disabled: phase === "uploading",
  });

  async function upload() {
    if (files.length === 0) return;
    setPhase("uploading");
    setProgress({ current: 0, total: files.length, file: files[0].name });
    setError(null);

    const fd = new FormData();
    for (const f of files) fd.append("files", f, f.name);

    const aborter = new AbortController();
    aborterRef.current = aborter;

    let completed = false;
    let errored = false;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        body: fd,
        signal: aborter.signal,
      });
      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        setPhase("error");
        setError(text || `Upload failed (${res.status}).`);
        return;
      }

      const { sawDoneEvent } = await consumeSse<IngestEvent>(res.body, {
        signal: aborter.signal,
        onEvent: (ev) => {
          if (ev.type === "progress" || ev.type === "file_done") {
            setProgress({
              current: ev.current,
              total: ev.total,
              file: ev.file,
            });
          } else if (ev.type === "done") {
            completed = true;
            onDone(files);
          } else if (ev.type === "error") {
            errored = true;
            setPhase("error");
            setError(ev.message);
          } else if (ev.type === "file_error") {
            // Soft per-file error — keep streaming.
            setError((prev) =>
              prev
                ? `${prev}; ${ev.file}: ${ev.message}`
                : `${ev.file}: ${ev.message}`,
            );
          }
        },
      });

      // Silent completion: ingest finished server-side (every file is
      // already persisted as it's processed) but the done event was
      // dropped. Treat as completion so the modal closes.
      if (
        !sawDoneEvent &&
        !completed &&
        !errored &&
        !aborter.signal.aborted
      ) {
        console.warn(
          "[ingest] stream closed without done event; treating as silent completion",
        );
        onDone(files);
      }
    } catch (err) {
      if (aborter.signal.aborted) return;
      setError(err instanceof Error ? err.message : String(err));
      setPhase("error");
    }
  }

  function removePending(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  const uploading = phase === "uploading";

  return (
    <div>
      <div
        {...getRootProps()}
        style={{
          border: `1.5px dashed ${
            isDragActive ? "var(--ink-1)" : "var(--hairline)"
          }`,
          borderRadius: 12,
          padding: "32px 24px",
          textAlign: "center",
          cursor: uploading ? "not-allowed" : "pointer",
          background: isDragActive ? "rgba(255,90,69,0.04)" : "transparent",
          transition: "all 160ms var(--ease)",
          opacity: uploading ? 0.5 : 1,
        }}
      >
        <input {...getInputProps()} />
        <div
          style={{
            fontSize: 15,
            color: "var(--ink-2)",
            letterSpacing: "-0.005em",
          }}
        >
          {promptLabel}
        </div>
      </div>

      {files.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div className="micro" style={{ marginBottom: 8 }}>
            {files.length} {files.length === 1 ? "file" : "files"} ready
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              maxHeight: 220,
              overflowY: "auto",
            }}
          >
            {files.map((f, i) => (
              <div
                key={`${f.name}-${i}`}
                className="row"
                style={{
                  fontSize: 13,
                  color: "var(--ink-2)",
                  gap: 12,
                  padding: "4px 0",
                }}
              >
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {f.name}
                </span>
                <span className="mono" style={{ fontSize: 11, color: "var(--ink-3)" }}>
                  {formatBytes(f.size)}
                </span>
                {!uploading && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => removePending(i)}
                    title="Remove"
                    style={{ width: 24, height: 24 }}
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      <line x1="6" y1="6" x2="18" y2="18" />
                      <line x1="18" y1="6" x2="6" y2="18" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {uploading && progress && (
        <div style={{ marginTop: 18 }}>
          <div
            style={{
              height: 4,
              width: "100%",
              background: "var(--hairline-soft)",
              borderRadius: 2,
              overflow: "hidden",
              marginBottom: 8,
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${(progress.current / progress.total) * 100}%`,
                background: "var(--coral)",
                borderRadius: 2,
                transition: "width 200ms linear",
              }}
            />
          </div>
          <div
            className="mono"
            style={{ fontSize: 11, color: "var(--ink-3)", letterSpacing: "-0.005em" }}
          >
            {progress.current} of {progress.total} · {progress.file}
          </div>
        </div>
      )}

      <div
        className="row"
        style={{ marginTop: 20, gap: 14, alignItems: "center", flexWrap: "wrap" }}
      >
        <Button
          variant="coral"
          onClick={upload}
          disabled={uploading || files.length === 0}
        >
          {uploading
            ? "Uploading…"
            : `Upload ${files.length || ""} ${
                files.length === 1 ? "file" : "files"
              }`.trim()}
        </Button>
        <button
          type="button"
          className="btn ghost"
          onClick={onCancel}
          disabled={uploading}
          style={{ height: 44, fontSize: 14, padding: "0 4px" }}
        >
          <span className="underline" style={{ borderColor: "var(--hairline)" }}>
            Cancel
          </span>
        </button>
      </div>

      {error && (
        <p
          className="ital"
          style={{
            fontSize: 14,
            color: "var(--coral-ink)",
            marginTop: 16,
            lineHeight: 1.5,
          }}
        >
          {error}
        </p>
      )}
    </div>
  );
}

// ───── Utilities ─────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
