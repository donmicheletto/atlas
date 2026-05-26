import * as React from "react";

type CardVariant = "default" | "flat" | "dashed";

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
  hoverable?: boolean;
  as?: "div" | "article" | "section";
};

/**
 * Card — wraps the `.card` shadow stack from globals.css.
 *
 * Set `hoverable` for the 2px lift + shadow-hover transition that
 * library cards and home tutorial steps use. Use `variant="flat"` for
 * a softer resting depth (e.g. nested cards inside a card) and
 * `variant="dashed"` for the empty-state add-affordance treatment.
 */
export function Card({
  variant = "default",
  hoverable = false,
  as = "div",
  className,
  children,
  ...rest
}: CardProps) {
  const classes = [
    "card",
    hoverable ? "hoverable" : "",
    variant === "flat" ? "flat" : "",
    variant === "dashed" ? "dashed" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  const Tag = as;
  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
