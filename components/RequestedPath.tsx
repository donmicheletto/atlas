"use client";

import { usePathname } from "next/navigation";

export function RequestedPath() {
  const pathname = usePathname();
  return (
    <code className="rounded bg-muted px-1.5 py-0.5 text-[0.8rem] font-mono break-all">
      {pathname}
    </code>
  );
}
