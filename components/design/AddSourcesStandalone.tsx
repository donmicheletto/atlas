"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AddSources, type AddedSource } from "@/components/design/AddSources";
import { Button } from "@/components/design/Button";

/**
 * Standalone variant of AddSources — full-page wrapper used on
 * /brands/[slug]/sources/new. Modal usage lives in OnboardFlow.
 *
 * Footer differs from the modal: a quiet "Back to {brand} · Sources"
 * link on the left and a "Done · return to sources" coral button on
 * the right that calls router.refresh() so the source list rebuilds
 * with the new items before navigating back.
 */
export function AddSourcesStandalone({
  slug,
  brandName,
}: {
  slug: string;
  brandName: string;
}) {
  const router = useRouter();
  const [added, setAdded] = useState<AddedSource[]>([]);

  function done() {
    router.push(`/brands/${slug}/sources`);
    router.refresh();
  }

  return (
    <div>
      <AddSources slug={slug} onAddedChange={setAdded} />

      <div
        style={{
          marginTop: 48,
          paddingTop: 24,
          borderTop: "1px solid var(--hairline-soft)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <Link
          href={`/brands/${slug}/sources`}
          className="btn ghost"
          style={{ height: 44, fontSize: 14, padding: "0 4px" }}
        >
          <span className="underline" style={{ borderColor: "var(--hairline)" }}>
            Back to {brandName}
          </span>
        </Link>

        <Button
          variant="coral"
          onClick={done}
          style={{ height: 52, fontSize: 15, padding: "0 26px" }}
        >
          {added.length > 0
            ? `Done · ${added.length} ${
                added.length === 1 ? "source" : "sources"
              } added`
            : "Done · return to sources"}
        </Button>
      </div>
    </div>
  );
}
