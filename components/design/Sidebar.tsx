"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { openOnboardFlow } from "@/components/design/OnboardFlow";

export type SidebarBrand = {
  slug: string;
  name: string;
};

type Props = {
  brands: SidebarBrand[];
};

/**
 * Sidebar — persistent left rail per the design (jsx-11 LibraryRail).
 *
 * Mounted by app/layout.tsx so every route inherits it. Reads the
 * real brand list (passed by the server layout from listBrands())
 * and derives the active brand from usePathname.
 */
export function Sidebar({ brands }: Props) {
  const pathname = usePathname() ?? "/";
  const activeRoute: "library" | "brand" | "other" =
    pathname === "/library"
      ? "library"
      : pathname.startsWith("/brands/")
        ? "brand"
        : "other";
  const activeSlug = (() => {
    const m = pathname.match(/^\/brands\/([^/]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  })();

  return (
    <aside className="rail" aria-label="Brands">
      <div className="rail-section">
        <div className="rail-label micro">Library</div>
        <Link
          href="/library"
          className={`rail-item ${activeRoute === "library" ? "active" : ""}`}
          style={{ marginBottom: 6, textDecoration: "none" }}
        >
          All brands
          <span
            className="mono"
            style={{
              marginLeft: "auto",
              fontSize: 11,
              color: "var(--ink-3)",
              letterSpacing: "-0.005em",
            }}
          >
            {brands.length}
          </span>
        </Link>
      </div>

      <div className="rail-section">
        <div className="rail-label micro">Brands</div>
        {brands.length === 0 ? (
          <div
            className="ital"
            style={{
              padding: "9px 12px",
              fontSize: 13,
              color: "var(--ink-3)",
              letterSpacing: "-0.005em",
              lineHeight: 1.4,
            }}
          >
            None yet.
          </div>
        ) : (
          brands.map((b) => (
            <Link
              key={b.slug}
              href={`/brands/${b.slug}/sources`}
              className={`rail-item ${activeSlug === b.slug ? "active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {b.name}
              </span>
            </Link>
          ))
        )}
        <button
          type="button"
          className="rail-new"
          onClick={openOnboardFlow}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Onboard new brand
        </button>
      </div>
    </aside>
  );
}
