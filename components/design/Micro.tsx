import * as React from "react";

type MicroProps = React.HTMLAttributes<HTMLSpanElement> & {
  as?: "span" | "div" | "p";
};

/**
 * Micro — the small ink-3 label (13px Geist, weight 500). Used for
 * "How it works" section labels, the "atlas runs on your machine" line,
 * brand-card metadata footers, and other quiet captions.
 */
export function Micro({ as = "div", className, children, ...rest }: MicroProps) {
  const classes = ["micro", className ?? ""].filter(Boolean).join(" ");
  const Tag = as;
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
