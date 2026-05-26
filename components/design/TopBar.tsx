import Link from "next/link";

/**
 * TopBar — the only persistent chrome.
 *
 * Sticky 56px strip with the small "atlas" wordmark on the left, a
 * quiet Settings link on the right, and an empty `#topbar-brand-slot`
 * div between them. The slot is a portal target: on /brands/[slug]/*
 * routes, BrandTabsBar mounts and portals its Back link + tab nav
 * into this slot, fading in once the user scrolls past the natural
 * tab row. On non-brand routes the slot stays empty (0-width flex
 * child) so the bar looks identical to before.
 *
 * The coral dot before the wordmark is provided by the
 * `.topbar .wordmark::before` rule in globals.css.
 */
export function TopBar() {
  return (
    <div className="topbar">
      <Link href="/" className="wordmark">atlas</Link>
      <div id="topbar-brand-slot" className="topbar-brand-slot" />
      <Link href="/settings" className="settings-link">Settings</Link>
    </div>
  );
}
