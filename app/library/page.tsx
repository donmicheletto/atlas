import { promises as fs } from "node:fs";
import path from "node:path";
import Link from "next/link";
import {
  brandDir,
  exists,
  listBrands,
  rawDir,
} from "@/lib/storage";
import { readCodexState } from "@/lib/codex";
import { PageTitle } from "@/components/design/PageTitle";
import { Card } from "@/components/design/Card";
import { OnboardButton } from "@/components/design/OnboardButton";

export const dynamic = "force-dynamic";

type BrandCard = {
  slug: string;
  name: string;
  positioning: string | null;
  sources: number;
  touched: string;
  touchedAt: string;
};

export default async function LibraryPage() {
  const cards = await loadCards();
  const totalSources = cards.reduce((acc, c) => acc + c.sources, 0);

  return (
    <div className="page fade-in">
      <div
        className="row"
        style={{
          alignItems: "baseline",
          justifyContent: "space-between",
          marginBottom: 48,
        }}
      >
        <div>
          <PageTitle>Library</PageTitle>
          {cards.length > 0 && (
            <div
              style={{
                fontSize: 12,
                color: "var(--ink-3)",
                letterSpacing: "-0.005em",
                marginTop: 12,
              }}
            >
              {cards.length} {cards.length === 1 ? "brand" : "brands"} ·{" "}
              {totalSources} {totalSources === 1 ? "source" : "sources"}
            </div>
          )}
        </div>
        {cards.length > 0 && <OnboardButton withPlus />}
      </div>

      {cards.length === 0 ? (
        <EmptyState />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: 20,
          }}
        >
          {cards.map((b) => (
            <BrandTile key={b.slug} brand={b} />
          ))}
        </div>
      )}
    </div>
  );
}

// ───── Empty state ────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        padding: "80px 0",
      }}
    >
      <Card style={{ padding: "56px 64px", textAlign: "center", maxWidth: 520 }}>
        <h2 className="section" style={{ marginBottom: 12 }}>
          No brands yet
        </h2>
        <p className="body" style={{ marginBottom: 28 }}>
          Begin by onboarding a brand. atlas will read its materials and
          build the Codex.
        </p>
        <OnboardButton />
      </Card>
    </div>
  );
}

// ───── Brand tile ─────────────────────────────────────────────────────

function BrandTile({ brand }: { brand: BrandCard }) {
  return (
    <Link
      href={`/brands/${brand.slug}/sources`}
      style={{ textDecoration: "none", color: "inherit", display: "block" }}
    >
      <Card
        as="article"
        hoverable
        style={{
          padding: "28px 28px 24px",
          minHeight: 200,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <h2
          style={{
            fontSize: 28,
            fontWeight: 500,
            letterSpacing: "-0.022em",
            lineHeight: 1.1,
            margin: 0,
            color: "var(--ink-1)",
          }}
        >
          {brand.name}
        </h2>
        <p
          className="ital"
          style={{
            fontSize: 16,
            lineHeight: 1.45,
            color: brand.positioning ? "var(--ink-2)" : "var(--ink-3)",
            margin: "14px 0 24px",
            flex: 1,
          }}
        >
          {brand.positioning ?? "Codex not yet built"}
        </p>
        <div
          className="row"
          style={{
            justifyContent: "space-between",
            alignItems: "baseline",
            borderTop: "1px solid var(--hairline-soft)",
            paddingTop: 14,
          }}
        >
          <span
            style={{
              fontSize: 11,
              color: "var(--ink-3)",
              letterSpacing: "-0.005em",
            }}
          >
            {brand.sources} {brand.sources === 1 ? "source" : "sources"}
          </span>
          <span
            style={{
              fontSize: 11,
              color: "var(--ink-3)",
              letterSpacing: "-0.005em",
            }}
          >
            Touched {brand.touched.toLowerCase()}
          </span>
        </div>
      </Card>
    </Link>
  );
}

// ───── Data loading ───────────────────────────────────────────────────

async function loadCards(): Promise<BrandCard[]> {
  const brands = (await listBrands()).filter((b) => !b.archived);
  const cards = await Promise.all(brands.map(toCard));
  // Most recently touched first.
  cards.sort((a, b) => b.touchedAt.localeCompare(a.touchedAt));
  return cards;
}

async function toCard(brand: { slug: string; name: string }): Promise<BrandCard> {
  const [positioning, sources, mtime] = await Promise.all([
    readPositioning(brand.slug),
    countSources(brand.slug),
    latestMtime(brandDir(brand.slug)),
  ]);
  const touchedAt = mtime ? mtime.toISOString() : "";
  return {
    slug: brand.slug,
    name: brand.name,
    positioning,
    sources,
    touched: humanize(mtime),
    touchedAt,
  };
}

async function readPositioning(slug: string): Promise<string | null> {
  const { positioning } = await readCodexState(slug);
  return positioning;
}

async function countSources(slug: string): Promise<number> {
  const dir = rawDir(slug);
  if (!(await exists(dir))) return 0;
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries.filter((e) => e.isFile() && e.name.endsWith(".json")).length;
  } catch {
    return 0;
  }
}

// Walk the brand directory and return the latest mtime across any file
// inside. Used to derive "Touched 2 hours ago" — touches include
// ingests, codex rebuilds, brief generation, etc.
async function latestMtime(dir: string): Promise<Date | null> {
  let latest: number = 0;
  const stack: string[] = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    let entries;
    try {
      entries = await fs.readdir(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const p = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(p);
      } else if (entry.isFile()) {
        try {
          const stat = await fs.stat(p);
          if (stat.mtimeMs > latest) latest = stat.mtimeMs;
        } catch {
          // ignore unreadable files
        }
      }
    }
  }
  return latest > 0 ? new Date(latest) : null;
}

function humanize(date: Date | null): string {
  if (!date) return "—";
  const now = Date.now();
  const diff = now - date.getTime();
  const min = 60 * 1000;
  const hour = 60 * min;
  const day = 24 * hour;
  const week = 7 * day;

  if (diff < min) return "Just now";
  if (diff < hour) {
    const n = Math.floor(diff / min);
    return `${n} ${n === 1 ? "minute" : "minutes"} ago`;
  }
  if (diff < day) {
    const n = Math.floor(diff / hour);
    return `${n} ${n === 1 ? "hour" : "hours"} ago`;
  }
  if (diff < 2 * day) return "Yesterday";
  if (diff < week) {
    const n = Math.floor(diff / day);
    return `${n} days ago`;
  }
  if (diff < 2 * week) return "Last week";
  if (diff < 3 * week) return "Two weeks ago";
  if (diff < 5 * week) {
    const n = Math.floor(diff / week);
    return `${n} weeks ago`;
  }
  // For older, fall back to a calendar month label.
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}
