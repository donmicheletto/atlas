"use client";

import { Button } from "@/components/design/Button";
import { openOnboardFlow } from "@/components/design/OnboardFlow";

type Props = {
  variant?: "default" | "coral" | "ghost";
  size?: "default" | "lg";
  withPlus?: boolean;
  style?: React.CSSProperties;
  children?: React.ReactNode;
};

/**
 * OnboardButton — small client wrapper that opens the OnboardFlow
 * modal. Sits in for the `<Link href="/brands/new">` callsites so
 * server pages can keep the rest of their tree on the server.
 */
export function OnboardButton({
  variant = "coral",
  size = "default",
  withPlus = false,
  style,
  children = "Onboard new brand",
}: Props) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={openOnboardFlow}
      style={style}
    >
      {children}
      {withPlus && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      )}
    </Button>
  );
}
