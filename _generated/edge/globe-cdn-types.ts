/** Minimal types for edge-routes (synced from pipeline). */
export type GlobeCdnAliasesMap = {
  version: 1;
  /** Friendly path → canonical path. */
  map: Record<string, string>;
};
