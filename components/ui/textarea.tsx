import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-[10px] border border-border bg-transparent",
        "px-3.5 py-2.5 text-[14px] leading-[1.55] text-foreground placeholder:text-foreground/40",
        "transition-colors duration-200 outline-none resize-none",
        "hover:border-[var(--ink-tertiary)]",
        "focus:border-[var(--ink-primary)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-[var(--accent)]",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
