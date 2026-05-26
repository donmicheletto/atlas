import { promises as fs } from "node:fs";
import path from "node:path";
import { readEnvFile, maskKey } from "@/lib/envFile";
import {
  dataDir,
  listBrands,
  rawDir,
  exists,
} from "@/lib/storage";
import { PageTitle } from "@/components/design/PageTitle";
import { SettingsCredentials } from "@/components/design/SettingsCredentials";
import { SettingsModels } from "@/components/design/SettingsModels";
import { SettingsStorage } from "@/components/design/SettingsStorage";

export const dynamic = "force-dynamic";

const MODEL_KEYS = [
  "ATLAS_MODEL",
  "ATLAS_CODEX_MODEL",
  "ATLAS_CONCEPTS_MODEL",
  "ATLAS_DECKS_MODEL",
  "ATLAS_MARKETING_MODEL",
] as const;
type ModelKey = (typeof MODEL_KEYS)[number];

export default async function SettingsPage() {
  const [env, version, dir, sizeBytes, brandCount, sourceCount] = await Promise.all(
    [
      readEnvFile(),
      readVersion(),
      Promise.resolve(dataDir()),
      computeDataSize(),
      countBrands(),
      countSources(),
    ],
  );

  const models = {} as Record<ModelKey, string>;
  for (const key of MODEL_KEYS) models[key] = env[key] ?? "";

  return (
    <div className="page fade-in" style={{ maxWidth: 980 }}>
      <div style={{ marginBottom: 56 }}>
        <div
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
            marginBottom: 14,
            fontWeight: 500,
          }}
        >
          atlas / Preferences
        </div>
        <PageTitle>Settings</PageTitle>
      </div>

      <Section number="01" title="API credentials">
        <SettingsCredentials
          hasInitialKey={Boolean(env.ANTHROPIC_API_KEY)}
          initialMasked={
            env.ANTHROPIC_API_KEY ? maskKey(env.ANTHROPIC_API_KEY) : ""
          }
        />
      </Section>

      <Section number="02" title="Models">
        <SettingsModels models={models} />
      </Section>

      <Section number="03" title="Storage">
        <SettingsStorage
          dataDir={dir}
          brandCount={brandCount}
          sourceCount={sourceCount}
          totalLabel={formatBytes(sizeBytes)}
        />
      </Section>

      <Section number="04" title="About" last>
        <AboutGrid version={version} />
      </Section>
    </div>
  );
}

// ───── Section card chrome ───────────────────────────────────────────

function Section({
  number,
  title,
  last,
  children,
}: {
  number: string;
  title: string;
  last?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className="card"
      style={{
        padding: "36px 44px",
        marginBottom: last ? 0 : 24,
      }}
    >
      <div
        className="row"
        style={{
          alignItems: "baseline",
          justifyContent: "space-between",
          marginBottom: 28,
        }}
      >
        <h2 className="section">{title}</h2>
        <span
          className="mono"
          style={{
            fontSize: 11,
            color: "var(--ink-3)",
            letterSpacing: "-0.005em",
          }}
        >
          {number}
        </span>
      </div>
      {children}
    </section>
  );
}

// ───── About ─────────────────────────────────────────────────────────

function AboutGrid({ version }: { version: string }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "max-content 1fr",
        columnGap: 48,
        rowGap: 16,
        alignItems: "baseline",
      }}
    >
      <span className="micro">Version</span>
      <span
        className="mono"
        style={{ fontSize: 14, color: "var(--ink-1)", letterSpacing: "-0.005em" }}
      >
        {version}
      </span>

      <span className="micro">Source</span>
      <span style={{ fontSize: 16 }}>
        <a
          href="https://github.com/anthropics/claude-code"
          target="_blank"
          rel="noreferrer"
          style={{
            color: "var(--ink-1)",
            textDecoration: "underline",
            textDecorationColor: "var(--ink-3)",
            textUnderlineOffset: 3,
          }}
        >
          github.com/anthropics/claude-code
        </a>
      </span>

      <span className="micro">License</span>
      <span style={{ fontSize: 16, color: "var(--ink-1)" }}>
        MIT · free for personal and commercial use
      </span>

      <span className="micro">Telemetry</span>
      <span style={{ fontSize: 16, color: "var(--ink-1)" }}>
        None. atlas runs locally; no account, no analytics.
      </span>
    </div>
  );
}

// ───── Server-side data helpers ──────────────────────────────────────

async function readVersion(): Promise<string> {
  try {
    const raw = await fs.readFile(
      path.join(process.cwd(), "package.json"),
      "utf8",
    );
    const obj = JSON.parse(raw) as { version?: string };
    return obj.version ?? "—";
  } catch {
    return "—";
  }
}

async function computeDataSize(): Promise<number> {
  const dir = dataDir();
  if (!(await exists(dir))) return 0;
  let total = 0;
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
          total += stat.size;
        } catch {
          // ignore unreadable files
        }
      }
    }
  }
  return total;
}

async function countBrands(): Promise<number> {
  const brands = await listBrands();
  return brands.filter((b) => !b.archived).length;
}

async function countSources(): Promise<number> {
  const brands = (await listBrands()).filter((b) => !b.archived);
  let total = 0;
  for (const brand of brands) {
    const dir = rawDir(brand.slug);
    if (!(await exists(dir))) continue;
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      total += entries.filter(
        (e) => e.isFile() && e.name.endsWith(".json"),
      ).length;
    } catch {
      // ignore
    }
  }
  return total;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
