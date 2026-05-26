/**
 * SourceDetailBody — renders the extracted `payload` of a SourceItem
 * in the new design system.
 *
 * Walks the JSON generically:
 *   depth 0 keys  → 28px section headings (weight 500, -0.02em)
 *   depth 1+ keys → mono micro labels above the value
 *   strings       → 18/1.6 ink-1 paragraph
 *   number/bool   → 18/1.6 ink-1 paragraph
 *   string[]      → em-dash list, no bullets
 *   object[]      → each item as a hairline-separated block
 *   nested obj    → recurses with deeper labels
 *
 * Key names are humanized so the page reads as long-form prose
 * ("brand_voice" → "Brand voice"), not a debug view.
 *
 * The ingest prompts now wrap every leaf as { value, provenance: { method,
 * source, raw } }. When that shape is detected, the value renders as the
 * primary text and provenance shows as a mono subscript so the page reads
 * as a paragraph with an attribution line, not as deeply nested JSON.
 */

function humanize(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const proseStyle = {
  fontSize: 18,
  lineHeight: 1.6,
  color: "var(--ink-1)",
  letterSpacing: "-0.005em",
} as const;

type ProvenanceWrapped = {
  value: unknown;
  provenance?: unknown;
  [k: string]: unknown;
};

function isProvenanceWrapped(v: unknown): v is ProvenanceWrapped {
  return Boolean(
    v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      "value" in v &&
      "provenance" in v,
  );
}

function ProvenanceSubscript({ prov }: { prov: unknown }) {
  if (!prov || typeof prov !== "object" || Array.isArray(prov)) return null;
  const p = prov as { method?: unknown; source?: unknown; raw?: unknown };
  const method = typeof p.method === "string" ? p.method : "";
  const source = typeof p.source === "string" ? p.source : "";
  const raw = typeof p.raw === "string" ? p.raw : "";
  const parts: string[] = [];
  if (method) parts.push(method);
  if (source) parts.push(source);
  if (parts.length === 0 && !raw) return null;

  // Suppress raw when it duplicates the value (common for `quoted` headlines
  // and CTAs where the verbatim text IS the value).
  return (
    <div
      className="mono"
      style={{
        fontSize: 11,
        color: "var(--ink-3)",
        letterSpacing: "0.02em",
        marginTop: 4,
      }}
    >
      {parts.length > 0 ? `(${parts.join(" · ")})` : ""}
    </div>
  );
}

function ProvenanceLeafNode({
  data,
  depth,
}: {
  data: ProvenanceWrapped;
  depth: number;
}) {
  const { value, provenance, ...rest } = data;
  const restEntries = Object.entries(rest).filter(
    ([, v]) => v !== null && v !== undefined && v !== "",
  );
  // If value is empty AND no extra fields populated, the whole leaf is
  // null-equivalent (e.g. engagement.likes when not visible in screenshot).
  if (
    (value === null || value === undefined || value === "") &&
    restEntries.length === 0
  ) {
    return null;
  }

  return (
    <div>
      <ValueNode value={value} depth={depth} />
      {restEntries.length > 0 && (
        <div style={{ marginTop: 6 }}>
          {restEntries.map(([k, v]) => (
            <div key={k} style={{ marginTop: 4 }}>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  color: "var(--ink-3)",
                  letterSpacing: "0.02em",
                  marginRight: 6,
                }}
              >
                {humanize(k)}:
              </span>
              <ValueNode value={v} depth={depth + 1} />
            </div>
          ))}
        </div>
      )}
      <ProvenanceSubscript prov={provenance} />
    </div>
  );
}

function ValueNode({ value, depth }: { value: unknown; depth: number }) {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "string") {
    return (
      <p style={{ ...proseStyle, margin: "8px 0 0" }}>{value}</p>
    );
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return (
      <p style={{ ...proseStyle, margin: "8px 0 0" }}>{String(value)}</p>
    );
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    const allPrimitive = value.every(
      (v) => typeof v === "string" || typeof v === "number",
    );
    if (allPrimitive) {
      return (
        <ul
          style={{ listStyle: "none", margin: "10px 0 0", padding: 0 }}
        >
          {value.map((v, i) => (
            <li
              key={i}
              style={{
                ...proseStyle,
                paddingLeft: 22,
                position: "relative",
                marginTop: 4,
              }}
            >
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  left: 0,
                  color: "var(--ink-3)",
                }}
              >
                —
              </span>
              {String(v)}
            </li>
          ))}
        </ul>
      );
    }
    return (
      <div style={{ marginTop: 10 }}>
        {value.map((v, i) => (
          <div
            key={i}
            style={{
              marginTop: i === 0 ? 0 : 20,
              paddingTop: i === 0 ? 0 : 20,
              borderTop: i === 0 ? "none" : "1px solid var(--hairline-soft)",
            }}
          >
            <ValueNode value={v} depth={depth + 1} />
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === "object") {
    if (isProvenanceWrapped(value)) {
      return <ProvenanceLeafNode data={value} depth={depth} />;
    }
    return (
      <ObjectNode data={value as Record<string, unknown>} depth={depth} />
    );
  }

  return null;
}

function ObjectNode({
  data,
  depth,
}: {
  data: Record<string, unknown>;
  depth: number;
}) {
  const entries = Object.entries(data).filter(
    ([, v]) => v !== null && v !== undefined && v !== "",
  );
  if (entries.length === 0) return null;

  return (
    <div>
      {entries.map(([key, value], i) => {
        const isTopLevel = depth === 0;
        return (
          <section
            key={key}
            style={{
              marginTop: i === 0 ? 0 : isTopLevel ? 48 : 20,
            }}
          >
            {isTopLevel ? (
              <h2
                style={{
                  fontSize: 28,
                  lineHeight: 1.2,
                  fontWeight: 500,
                  letterSpacing: "-0.02em",
                  color: "var(--ink-1)",
                  margin: 0,
                }}
              >
                {humanize(key)}
              </h2>
            ) : (
              <div className="micro" style={{ marginBottom: 4 }}>
                {humanize(key)}
              </div>
            )}
            <ValueNode value={value} depth={depth + 1} />
          </section>
        );
      })}
    </div>
  );
}

export function SourceDetailBody({ data }: { data: unknown }) {
  if (!data || typeof data !== "object") return null;
  if (Array.isArray(data)) return <ValueNode value={data} depth={0} />;
  return <ObjectNode data={data as Record<string, unknown>} depth={0} />;
}
