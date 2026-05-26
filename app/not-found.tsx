import Link from "next/link";
import { RequestedPath } from "@/components/RequestedPath";

export default function NotFound() {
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
      <h1 className="page-title">Page not found.</h1>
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
        The path <RequestedPath /> doesn&apos;t match any route. It may
        have moved, been renamed, or never existed.
      </p>

      <hr
        style={{
          margin: "48px 0 24px",
          border: "none",
          borderTop: "1px solid var(--hairline)",
        }}
      />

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
        <span className="underline" style={{ borderColor: "var(--hairline)" }}>
          Home
        </span>
      </Link>
    </div>
  );
}
