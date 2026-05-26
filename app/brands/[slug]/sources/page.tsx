import Link from "next/link";
import { listSourceItems, kindLabel, shortDate } from "@/lib/sources";
import { BrandHeader } from "@/components/design/BrandHeader";
import { Card } from "@/components/design/Card";
import { Button } from "@/components/design/Button";

export const dynamic = "force-dynamic";

export default async function SourcesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sources = await listSourceItems(slug);
  // Reverse so most-recent ingest sits at the top, matching the
  // "Sort: most recent" label.
  const ordered = [...sources].reverse();

  return (
    <div className="page fade-in">
      <BrandHeader slug={slug} />

      <div
        className="row"
        style={{
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 18,
        }}
      >
        <div className="micro">
          {sources.length === 0
            ? "No sources yet"
            : `${sources.length} ${sources.length === 1 ? "source" : "sources"} · ingested`}
        </div>
        {sources.length > 0 && (
          <div className="micro" style={{ color: "var(--ink-3)" }}>
            Sort: most recent
          </div>
        )}
      </div>

      <AddSourceCard slug={slug} />

      {ordered.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            marginTop: 14,
          }}
        >
          {ordered.map((s) => (
            <SourceRow key={s.itemId} slug={slug} item={s} />
          ))}
        </div>
      )}
    </div>
  );
}

// ───── Add source ─────────────────────────────────────────────────────

function AddSourceCard({ slug }: { slug: string }) {
  const addHref = `/brands/${slug}/sources/new`;
  return (
    <Card
      variant="dashed"
      style={{ padding: 24 }}
    >
      <div
        className="row"
        style={{ justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}
      >
        <div className="row" style={{ gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: "var(--base)",
              border: "1px solid var(--hairline)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ink-2)",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
          <div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 500,
                color: "var(--ink-1)",
                letterSpacing: "-0.012em",
              }}
            >
              Add source
            </div>
            <div className="body" style={{ fontSize: 14, marginTop: 2 }}>
              Upload a file, paste a URL, or take a screenshot.
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <AddButton href={`${addHref}#docs`} label="Upload file" />
          <AddButton href={`${addHref}#website`} label="Paste URL" />
          <AddButton href={`${addHref}#instagram`} label="Take screenshot" />
        </div>
      </div>
    </Card>
  );
}

function AddButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      style={{ textDecoration: "none" }}
    >
      <Button
        style={{ height: 44, fontSize: 14, padding: "0 18px" }}
      >
        {label}
      </Button>
    </Link>
  );
}

// ───── Source row ─────────────────────────────────────────────────────

type Item = Awaited<ReturnType<typeof listSourceItems>>[number];

function SourceRow({ slug, item }: { slug: string; item: Item }) {
  const label = kindLabel(item.kind);
  const date = item.ingestedAt ? shortDate(item.ingestedAt) : null;
  return (
    <Link
      href={`/brands/${slug}/sources/${item.itemId}`}
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
    >
      <Card as="article" hoverable style={{ padding: "20px 22px" }}>
        <div className="row" style={{ gap: 18, alignItems: "center" }}>
          <SourceTypeIcon kind={item.kind} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div
              className="row"
              style={{ gap: 12, alignItems: "baseline", marginBottom: 6 }}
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
                  whiteSpace: "nowrap",
                }}
              >
                {label}
              </span>
              {item.subtitle && (
                <span
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-3)",
                    letterSpacing: "-0.005em",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.subtitle}
                </span>
              )}
              {date && (
                <span
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-3)",
                    letterSpacing: "-0.005em",
                    marginLeft: "auto",
                  }}
                >
                  Ingested {date}
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: 19,
                fontWeight: 500,
                letterSpacing: "-0.014em",
                color: "var(--ink-1)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {item.title}
            </div>
          </div>
          <div className="row" style={{ gap: 4 }}>
            <span
              className="icon-btn"
              aria-hidden
              style={{ pointerEvents: "none" }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              >
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

// ───── Source type icon ───────────────────────────────────────────────

const STROKE = "#5C5C56";
const FAINT = "#C9C7C0";

function SourceTypeIcon({ kind }: { kind: Item["kind"] }) {
  const s = { width: 36, height: 36 } as const;
  if (kind === "pdf") {
    return (
      <svg style={s} viewBox="0 0 24 24" fill="none" stroke={STROKE} strokeWidth="1.2">
        <path d="M6 3 h9 l4 4 v14 a1 1 0 0 1 -1 1 h-12 a1 1 0 0 1 -1 -1 v-17 a1 1 0 0 1 1 -1 z" />
        <path d="M15 3 v4 h4" />
        <line x1="8" y1="14" x2="16" y2="14" stroke={FAINT} />
        <line x1="8" y1="17" x2="14" y2="17" stroke={FAINT} />
      </svg>
    );
  }
  if (kind === "website") {
    return (
      <svg style={s} viewBox="0 0 24 24" fill="none" stroke={STROKE} strokeWidth="1.2">
        <circle cx="12" cy="12" r="8" />
        <ellipse cx="12" cy="12" rx="3.5" ry="8" />
        <line x1="4" y1="12" x2="20" y2="12" />
      </svg>
    );
  }
  if (
    kind === "instagram_post" ||
    kind === "instagram_story" ||
    kind === "instagram_reel" ||
    kind === "instagram_carousel" ||
    kind === "image"
  ) {
    return (
      <svg style={s} viewBox="0 0 24 24" fill="none" stroke={STROKE} strokeWidth="1.2">
        <rect x="4" y="5" width="16" height="14" rx="1.5" />
        <circle cx="9" cy="10" r="1.5" />
        <path d="M4 17 l5 -5 l4 4 l3 -3 l4 4" />
      </svg>
    );
  }
  // ad
  return (
    <svg style={s} viewBox="0 0 24 24" fill="none" stroke={STROKE} strokeWidth="1.2">
      <rect x="3" y="6" width="18" height="12" rx="1.5" />
      <line x1="7" y1="10" x2="17" y2="10" stroke={FAINT} />
      <line x1="7" y1="13" x2="14" y2="13" stroke={FAINT} />
    </svg>
  );
}
