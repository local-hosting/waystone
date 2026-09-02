import fs from 'node:fs';
import path from 'node:path';
import { resolveShapesRepoRoot } from '../../../../src/pipeline/workspace/data-home.js';
import { censusAdapterPaths } from '../../../../adapters/census/paths.js';

/** Committed slug → county FIPS reference (tracked when present under schemes/dma/reference). */
export function dmaSchemeReferenceIndexPath(): string {
  const repoRoot = resolveShapesRepoRoot();
  const schemeRef = path.join(repoRoot, 'etl/layers/market/schemes/dma/reference/county-to-dma.json');
  const legacyRef = path.join(censusAdapterPaths.counties, 'index.json');
  return schemeRef;
}

/** Resolve DMA reference table — scheme reference dir first, then ingest counties index. */
export function resolveDmaReferenceIndexPath(): string {
  for (const candidate of resolveDmaReferenceIndexCandidates()) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return dmaSchemeReferenceIndexPath();
}

export function resolveDmaReferenceIndexCandidates(): string[] {
  const schemeRef = dmaSchemeReferenceIndexPath();
  const legacyRef = path.join(censusAdapterPaths.counties, 'index.json');
  return [schemeRef, legacyRef];
}
