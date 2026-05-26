import * as React from "react";

type InputUnderlineProps = React.InputHTMLAttributes<HTMLInputElement>;

/**
 * InputUnderline — the underlined editorial input (`.input-underline`).
 *
 * No fill, no rounded box — just a 1px hairline on the bottom that
 * strengthens to ink-1 on focus. Used by the home Step 00 API key
 * field, the OnboardFlow brand-name step, and the Settings sections.
 */
export const InputUnderline = React.forwardRef<HTMLInputElement, InputUnderlineProps>(
  function InputUnderline({ className, ...rest }, ref) {
    const classes = ["input-underline", className ?? ""].filter(Boolean).join(" ");
    return <input ref={ref} className={classes} {...rest} />;
  },
);
