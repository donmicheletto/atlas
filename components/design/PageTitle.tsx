import * as React from "react";

type PageTitleProps = React.HTMLAttributes<HTMLHeadingElement>;

/**
 * PageTitle — the 56px h1 typeset used by Library, Settings, and brand
 * sub-pages (`h1.page-title` in globals.css).
 */
export function PageTitle({ className, children, ...rest }: PageTitleProps) {
  const classes = ["page-title", className ?? ""].filter(Boolean).join(" ");
  return (
    <h1 className={classes} {...rest}>
      {children}
    </h1>
  );
}
