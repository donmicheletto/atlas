"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type BrandTab =
  | "sources"
  | "codex"
  | "marketing"
  | "concepts"
  | "adcopy";

const TABS: ReadonlyArray<{ id: BrandTab; label: string; segment: string }> = [
  { id: "sources", label: "Sources", segment: "sources" },
  { id: "codex", label: "Codex", segment: "codex" },
  { id: "marketing", label: "Marketing", segment: "marketing" },
  { id: "concepts", label: "Concepts", segment: "concepts" },
  { id: "adcopy", label: "Ad copy", segment: "ad-copy" },
];

function activeFromPath(slug: string, pathname: string): BrandTab | null {
  const prefix = `/brands/${slug}/`;
  if (!pathname.startsWith(prefix)) return null;
  const rest = pathname.slice(prefix.length);
  const seg = rest.split("/")[0];
  switch (seg) {
    case "sources":
      return "sources";
    case "codex":
      return "codex";
    case "marketing":
    case "plan":
      return "marketing";
    case "concepts":
      return "concepts";
    case "ad-copy":
      return "adcopy";
    default:
      return null;
  }
}

/**
 * BrandTabsBar — natural-position tab nav + a portal that migrates the
 * same nav into the TopBar on scroll.
 *
 * Two render targets, same content:
 *   1. Natural-flow bar (below the page title chrome). Always visible
 *      when scrolled to the top of the page. Scrolls away normally.
 *   2. Portal into `#topbar-brand-slot` (the empty placeholder inside
 *      TopBar). Holds an identical Back + tabs group at opacity 0 by
 *      default; an IntersectionObserver on the natural bar toggles
 *      `.is-active` once the natural bar leaves the viewport, fading
 *      the in-topbar copy in over 200ms.
 *
 * Active tab is derived from pathname so /plan/[file] highlights the
 * Marketing tab (reading views inherit their parent section).
 */
export function BrandTabsBar({ slug }: { slug: string }) {
  const pathname = usePathname() ?? "";
  const active = activeFromPath(slug, pathname);
  const naturalBarRef = useRef<HTMLDivElement | null>(null);
  const [topbarSlot, setTopbarSlot] = useState<HTMLElement | null>(null);
  const [showInTopbar, setShowInTopbar] = useState(false);

  useEffect(() => {
    setTopbarSlot(document.getElementById("topbar-brand-slot"));
  }, []);

  useEffect(() => {
    const el = naturalBarRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowInTopbar(!entry.isIntersecting),
      { rootMargin: "-56px 0px 0px 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const backLink = (
    <Link
      href="/library"
      className="brand-back-link"
      aria-label="Back to library"
    >
      <span aria-hidden style={{ marginRight: 6 }}>
        ←
      </span>
      <span className="brand-back-link-label">Back</span>
    </Link>
  );

  const tabsNav = (
    <nav className="brand-tabs-nav" aria-label="Brand sections">
      {TABS.map((t) => (
        <Link
          key={t.id}
          href={`/brands/${slug}/${t.segment}`}
          className={`tab ${active === t.id ? "active" : ""}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <>
      <div ref={naturalBarRef} className="brand-tabs-bar">
        <div className="brand-tabs-bar-inner">
          {backLink}
          {tabsNav}
        </div>
      </div>
      {topbarSlot &&
        createPortal(
          <div
            className={`topbar-brand-content${showInTopbar ? " is-active" : ""}`}
            aria-hidden={!showInTopbar}
          >
            {backLink}
            {tabsNav}
          </div>,
          topbarSlot,
        )}
    </>
  );
}
