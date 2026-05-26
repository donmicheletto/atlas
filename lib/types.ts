export type Brand = {
  name: string;
  slug: string;
  createdAt: string;
  archived?: boolean;
};

export type SourceStatus = "not_started" | "processing" | "done" | "error";

export type SourceKey = "docs" | "website" | "instagram" | "ads";

export type SourceInfo = {
  status: SourceStatus;
  summary?: string;
  ingestedAt?: string;
  count?: number;
};

export type BrandStatus = {
  brand: Brand;
  sources: Record<SourceKey, SourceInfo>;
  hasCodex: boolean;
  codexUpdatedAt?: string;
};
