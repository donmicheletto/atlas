import * as React from "react";
import { PageTitle } from "@/components/design/PageTitle";
import { Micro } from "@/components/design/Micro";

/**
 * Placeholder — Phase A only.
 *
 * Lets every route render in the new shell before Phase B wires the
 * real design. Replaced page-by-page in Phase B.
 */
export function Placeholder({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page fade-in">
      <div className="row" style={{ alignItems: "baseline", justifyContent: "space-between", marginBottom: 48 }}>
        <PageTitle>{title}</PageTitle>
      </div>
      <Micro style={{ marginTop: 12 }}>{hint}</Micro>
      {children}
    </div>
  );
}
