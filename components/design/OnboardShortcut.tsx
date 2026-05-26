"use client";

import { useEffect } from "react";
import { openOnboardFlow } from "@/components/design/OnboardFlow";

/**
 * OnboardShortcut — binds ⌘N (or Ctrl-N on non-Mac) globally.
 *
 * Dispatches the open event the OnboardFlow modal listens for.
 * Browsers reserve Ctrl-N for "new window"; we preventDefault on
 * atlas pages because the chord is more useful as the onboarding
 * trigger here.
 */
export function OnboardShortcut() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        !e.shiftKey &&
        !e.altKey &&
        e.key.toLowerCase() === "n"
      ) {
        e.preventDefault();
        openOnboardFlow();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
