"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";

/**
 * CodexBody — renders the Codex markdown in the new design language.
 *
 * Suppresses h1 (the card already shows the brand title and the
 * Codex's own `# Codex: X` heading would just repeat it). h2 becomes
 * the 28px section title; h3 the 22px sub-head. Body paragraphs at
 * 18/1.6 ink-1, em-dashed lists, blockquote with a left hairline.
 */

const components: Components = {
  h1: () => null,
  h2: ({ children, ...props }) => (
    <h3
      style={{
        fontSize: 28,
        fontWeight: 500,
        letterSpacing: "-0.02em",
        lineHeight: 1.2,
        margin: "44px 0 18px",
        color: "var(--ink-1)",
      }}
      {...props}
    >
      {children}
    </h3>
  ),
  h3: ({ children, ...props }) => (
    <h4
      style={{
        fontSize: 22,
        fontWeight: 500,
        letterSpacing: "-0.014em",
        lineHeight: 1.25,
        margin: "32px 0 12px",
        color: "var(--ink-1)",
      }}
      {...props}
    >
      {children}
    </h4>
  ),
  p: ({ children, ...props }) => (
    <p
      style={{
        fontSize: 18,
        lineHeight: 1.6,
        color: "var(--ink-1)",
        margin: "16px 0 0",
        letterSpacing: "-0.005em",
      }}
      {...props}
    >
      {children}
    </p>
  ),
  ul: ({ children, ...props }) => (
    <ul style={{ listStyle: "none", margin: "16px 0 0", padding: 0 }} {...props}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol style={{ listStyle: "none", margin: "16px 0 0", padding: 0 }} {...props}>
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li
      style={{
        fontSize: 18,
        lineHeight: 1.6,
        color: "var(--ink-1)",
        margin: "6px 0 0",
        paddingLeft: 24,
        position: "relative",
        letterSpacing: "-0.005em",
      }}
      {...props}
    >
      <span
        aria-hidden
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          color: "var(--ink-3)",
        }}
      >
        —
      </span>
      {children}
    </li>
  ),
  strong: ({ children, ...props }) => (
    <strong style={{ fontWeight: 600, color: "var(--ink-1)" }} {...props}>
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
      style={{
        fontStyle: "italic",
        borderLeft: "1px solid var(--hairline)",
        paddingLeft: 20,
        margin: "24px 0 0",
        color: "var(--ink-2)",
        fontSize: 18,
        lineHeight: 1.6,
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
        fontSize: 14,
        color: "var(--ink-1)",
        background: "transparent",
        padding: 0,
      }}
      {...props}
    >
      {children}
    </code>
  ),
  hr: () => <hr className="hairline" style={{ margin: "40px 0" }} />,
  a: ({ children, href, ...props }) => (
    <a
      href={href}
      style={{
        color: "var(--ink-1)",
        textDecoration: "underline",
        textDecorationColor: "var(--hairline)",
        textUnderlineOffset: "3px",
      }}
      {...props}
    >
      {children}
    </a>
  ),
};

export function CodexBody({ markdown }: { markdown: string }) {
  // rehype-slug adds id="..." to every heading based on its text content,
  // so the DocumentReader contents rail's `#section-name` hrefs resolve
  // to real targets and browser-default anchor scrolling works.
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeSlug]}
      components={components}
    >
      {markdown}
    </ReactMarkdown>
  );
}
