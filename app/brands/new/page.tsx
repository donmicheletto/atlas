"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

/**
 * New brand page.
 *
 * Single underlined input for the brand name plus a coral Create / ghost
 * Cancel pair. Slug is derived from the name on the server and immutable
 * once created — the italic note below explains.
 */
export default function NewBrandPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Brand name can't be empty.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/brands", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = (await res.json()) as
        | { brand: { slug: string; name: string; createdAt: string } }
        | { error: string };
      if (!res.ok) {
        const message =
          "error" in data ? data.error : "Could not create the brand.";
        toast.error(message);
        setSubmitting(false);
        return;
      }
      if (!("brand" in data)) {
        toast.error("Unexpected response from server.");
        setSubmitting(false);
        return;
      }
      router.push(`/brands/${data.brand.slug}`);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast.error(`Network error: ${message}`);
      setSubmitting(false);
    }
  }

  return (
    <div className="page fade-in" style={{ maxWidth: 760, padding: "64px 0 96px" }}>
      <Link
        href="/"
        className="btn ghost"
        style={{ height: 36, fontSize: 14, padding: "0 0", marginBottom: 56 }}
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

      <header>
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
          New brand
        </div>
        <h1 className="page-title">Name it.</h1>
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
          atlas creates a folder on disk under that name. The URL slug
          is derived from the name and cannot be changed later.
        </p>
      </header>

      <hr
        style={{
          margin: "48px 0 32px",
          border: "none",
          borderTop: "1px solid var(--hairline)",
        }}
      />

      <form onSubmit={onSubmit}>
        <label
          htmlFor="brand-name"
          className="mono"
          style={{
            display: "block",
            fontSize: 11,
            color: "var(--ink-3)",
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            fontWeight: 500,
            marginBottom: 10,
          }}
        >
          Brand name
        </label>
        <input
          id="brand-name"
          className="input-underline"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Acme"
          autoFocus
          disabled={submitting}
          style={{ fontSize: 22 }}
        />

        <div
          style={{
            display: "flex",
            gap: 24,
            alignItems: "center",
            marginTop: 32,
          }}
        >
          <button
            type="submit"
            disabled={submitting || !name.trim()}
            className="btn coral"
            style={{
              height: 44,
              fontSize: 15,
              padding: "0 22px",
              opacity: submitting || !name.trim() ? 0.5 : 1,
            }}
          >
            {submitting ? "Creating…" : "Create →"}
          </button>
          <Link
            href="/"
            className="btn ghost"
            style={{ height: 36, fontSize: 14, padding: "0 0" }}
          >
            <span
              className="underline"
              style={{ borderColor: "var(--hairline)" }}
            >
              Cancel
            </span>
          </Link>
        </div>
      </form>
    </div>
  );
}
