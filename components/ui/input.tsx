import * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-[10px] border border-border bg-transparent",
        "px-3.5 py-2 text-[14px] text-foreground placeholder:text-foreground/40",
        "transition-colors duration-200 outline-none",
        "hover:border-[var(--ink-tertiary)]",
        "focus:border-[var(--ink-primary)]",
        "file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-[var(--accent)]",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
