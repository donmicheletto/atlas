"use client";

import { useState } from "react";
import { Button } from "@/components/design/Button";

type Props = {
  dataDir: string;
  brandCount: number;
  sourceCount: number;
  totalLabel: string;
};

export function SettingsStorage({
  dataDir,
  brandCount,
  sourceCount,
  totalLabel,
}: Props) {
  const [revealMsg, setRevealMsg] = useState<string | null>(null);

  async function reveal() {
    setRevealMsg(null);
    try {
      const res = await fetch("/api/settings/reveal", { method: "POST" });
      const data = (await res.json()) as
        | { ok: true; path: string }
        | { ok: false; message: string };
      if (!data.ok) {
        setRevealMsg(`Couldn't open the data folder: ${data.message}`);
        return;
      }
      setRevealMsg(`Opened ${data.path} in the file browser.`);
      setTimeout(() => setRevealMsg(null), 4000);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setRevealMsg(`Couldn't open the data folder: ${message}`);
    }
  }

  return (
    <>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "max-content 1fr",
          columnGap: 48,
          rowGap: 16,
          alignItems: "baseline",
        }}
      >
        <span className="micro">Directory</span>
        <span
          className="mono"
          style={{
            fontSize: 14,
            color: "var(--ink-1)",
            letterSpacing: "-0.005em",
            wordBreak: "break-all",
          }}
        >
          {dataDir}
        </span>

        <span className="micro">Brands</span>
        <span style={{ fontSize: 16, color: "var(--ink-1)" }}>
          {brandCount === 0
            ? "None yet"
            : `${brandCount} onboarded · ${sourceCount} ${sourceCount === 1 ? "source" : "sources"} total`}
        </span>

        <span className="micro">Disk used</span>
        <span style={{ fontSize: 16, color: "var(--ink-1)" }}>
          {totalLabel}
        </span>
      </div>

      <div className="row" style={{ marginTop: 32, gap: 12, flexWrap: "wrap" }}>
        <Button
          onClick={reveal}
          style={{ height: 44, fontSize: 14, padding: "0 18px" }}
        >
          Reveal in file browser
        </Button>
      </div>

      {revealMsg && (
        <p
          className="ital"
          style={{
            fontSize: 13,
            color: "var(--ink-3)",
            marginTop: 16,
            lineHeight: 1.4,
          }}
        >
          {revealMsg}
        </p>
      )}
    </>
  );
}
