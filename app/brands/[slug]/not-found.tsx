import Link from "next/link";
import { RequestedPath } from "@/components/RequestedPath";
import { listBrands } from "@/lib/storage";

export default async function BrandNotFound() {
  const brands = await listBrands();
  const live = brands.filter((b) => !b.archived);

  return (
    <div className="page fade-in" style={{ maxWidth: 760, padding: "96px 0" }}>
      <div
        className="mono"
        style={{
          fontSize: 11,
          color: "var(--ink-3)",
          letterSpacing: "0.05em",
          textTransform: "uppercase",
          fontWeight: 500,
          marginBottom: 18,
        }}
      >
        Atlas · Not found
      </div>
      <h1 className="page-title">No such brand.</h1>
      <p
        className="ital"
        style={{
          fontSize: 19,
          lineHeight: 1.5,
          color: "var(--ink-2)",
          marginTop: 18,
          letterSpacing: "-0.005em",
        }}
      >
        The path <RequestedPath /> doesn&apos;t match a brand atlas knows
        about.
      </p>

      {live.length > 0 ? (
        <div style={{ marginTop: 56 }}>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: "var(--ink-3)",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              fontWeight: 500,
              marginBottom: 16,
            }}
          >
            Available
          </div>
          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              borderTop: "1px solid var(--hairline)",
            }}
          >
            {live.map((b) => (
              <li
                key={b.slug}
                style={{ borderBottom: "1px solid var(--hairline)" }}
              >
                <Link
                  href={`/brands/${b.slug}`}
                  style={{
                    display: "block",
                    padding: "16px 0",
                    fontSize: 18,
                    color: "var(--ink-1)",
                    textDecoration: "none",
                  }}
                >
                  {b.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          gap: 32,
          alignItems: "center",
          marginTop: 48,
        }}
      >
        <Link
          href="/"
          className="btn ghost"
          style={{ height: 36, fontSize: 14, padding: "0 0" }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            style={{ marginRight: 8 }}
          >
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="11,6 5,12 11,18" />
          </svg>
          <span
            className="underline"
            style={{ borderColor: "var(--hairline)" }}
          >
            Home
          </span>
        </Link>
        <Link
          href="/brands/new"
          style={{
            fontSize: 14,
            color: "var(--coral-ink)",
            textDecoration: "none",
            fontWeight: 500,
            letterSpacing: "-0.005em",
          }}
        >
          + New brand
        </Link>
      </div>
    </div>
  );
}
