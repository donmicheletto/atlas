"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * CodexProse
 *
 * Renders the Codex markdown as long-form editorial prose:
 *
 *   h1   suppressed entirely — the section header (II. Codex) already
 *        says everything the markdown title would. Stripping it stops
 *        the page from reading "II. Codex / Codex: {Brand Name}".
 *   h2   chapter head, display serif at 32-40px (responsive clamp).
 *        Atlas's codex.md uses "## N. SectionName" — the numbering
 *        stays in the output for editorial weight.
 *   h3   sub-head, display serif at 22px.
 *   p    body serif 18/28, ink-secondary. The Codex is long-form
 *        reading and gets the wider leading from the brief.
 *   ul/ol  em-dashed list — no disc bullets, no numerals.
 *   strong  bumps weight to 600 without changing color (we don't
 *           highlight emphasis with ink-red; that's reserved for
 *           printer's-mark moments).
 *   blockquote  italic with a single hairline rule on the left.
 *
 * Used in Section II of the publication AND inside CodexStream, so
 * the streaming text matches the static reading view exactly.
 */

const proseColor = "var(--ink-secondary)";
const bodyStyle = {
  fontSize: "18px",
  lineHeight: "28px",
  color: proseColor,
  margin: 0,
} as const;

const components: Components = {
  // Suppress h1 entirely. The section header is the page-level title.
  h1: () => null,
  h2: ({ children, ...props }) => (
    <h2
      className="display-serif"
      style={{
        fontSize: "clamp(28px, 3.2vw, 36px)",
        lineHeight: 1.15,
        fontWeight: 400,
        letterSpacing: "-0.015em",
        color: "var(--ink-primary)",
        margin: "56px 0 16px 0",
      }}
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3
      className="display-serif"
      style={{
        fontSize: "22px",
        lineHeight: 1.25,
        fontWeight: 400,
        letterSpacing: "-0.01em",
        color: "var(--ink-primary)",
        margin: "32px 0 8px 0",
      }}
      {...props}
    >
      {children}
    </h3>
  ),
  p: ({ children, ...props }) => (
    <p
      className="body-serif"
      style={{ ...bodyStyle, marginTop: "16px" }}
      {...props}
    >
      {children}
    </p>
  ),
  ul: ({ children, ...props }) => (
    <ul
      style={{ listStyle: "none", margin: "16px 0 0 0", padding: 0 }}
      {...props}
    >
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol
      style={{ listStyle: "none", margin: "16px 0 0 0", padding: 0 }}
      {...props}
    >
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li
      className="body-serif"
      style={{
        ...bodyStyle,
        paddingLeft: "24px",
        position: "relative",
        marginTop: "6px",
      }}
      {...props}
    >
      <span
        aria-hidden
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          color: "var(--ink-tertiary)",
        }}
      >
        —
      </span>
      {children}
    </li>
  ),
  strong: ({ children, ...props }) => (
    <strong
      style={{ fontWeight: 600, color: "var(--ink-primary)" }}
      {...props}
    >
      {children}
    </strong>
  ),
  em: ({ children, ...props }) => (
    <em style={{ fontStyle: "italic" }} {...props}>
      {children}
    </em>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      className="body-serif"
      style={{
        fontStyle: "italic",
        borderLeft: "1px solid var(--rule)",
        paddingLeft: "20px",
        margin: "24px 0 0 0",
        color: "var(--ink-secondary)",
        fontSize: "18px",
        lineHeight: "28px",
      }}
      {...props}
    >
      {children}
    </blockquote>
  ),
  code: ({ children, ...props }) => (
    <code
      className="mono"
      style={{
        fontSize: "14px",
        color: "var(--ink-primary)",
        background: "transparent",
        padding: 0,
      }}
      {...props}
    >
      {children}
    </code>
  ),
  hr: () => (
    <hr
      className="hairline"
      style={{ margin: "40px 0" }}
    />
  ),
  a: ({ children, href, ...props }) => (
    <a
      href={href}
      style={{
        color: "var(--ink-primary)",
        textDecoration: "underline",
        textDecorationColor: "var(--rule)",
        textUnderlineOffset: "3px",
      }}
      {...props}
    >
      {children}
    </a>
  ),
};

export function CodexProse({ markdown }: { markdown: string }) {
  return (
    <div className="codex-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
