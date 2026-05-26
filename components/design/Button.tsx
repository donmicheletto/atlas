import * as React from "react";

type Variant = "default" | "coral" | "ghost";
type Size = "default" | "lg";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

/**
 * Button — wraps the `.btn` classes from globals.css.
 *
 * Variants:
 *   default  white surface, shadow stack, ink-1 label
 *   coral    coral fill, coral-tinted shadow glow, white label
 *   ghost    transparent, no shadow, ink-2 label, used for quiet
 *            secondary actions (e.g. "Save key" on the home setup)
 *
 * Sizes:
 *   default  56px tall, 17px label
 *   lg       64px tall, 18px label — for the home hero CTAs
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { variant = "default", size = "default", className, children, type, ...rest },
    ref,
  ) {
    const classes = [
      "btn",
      variant === "coral" ? "coral" : "",
      variant === "ghost" ? "ghost" : "",
      size === "lg" ? "lg" : "",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <button ref={ref} type={type ?? "button"} className={classes} {...rest}>
        {children}
      </button>
    );
  },
);
