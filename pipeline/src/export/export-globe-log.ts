/**
 * Human-readable Globe CDN export summaries (per-layer breakdowns).
 */

import { c } from '../pipeline/terminal-color.js';
import type { ExportH3CrosswalkResult } from './export-h3-crosswalk.js';
import type { GlobeCdnCountry } from '../../../host/types/globe-cdn.js';
import type { StatePlaceCatalog } from './export-census-places.js';
import type { ExportStateBoundariesResult } from './export-state-boundaries.js';

const INDENT = ' '.repeat(12);

function line(label: string, body: string): void {
  console.log(`  ${c.dim(label.padEnd(8))}${body}`);
}

function cont(body: string): void {
  console.log(`${INDENT}${body}`);
}

export function logCountyExport(count: number, bulkUrl: string): void {
  line('county', `${count.toLocaleString()} FIPS shapes · ${bulkUrl}`);
  cont('per-county /us/county/{fips} + /us/indexes/counties.json');
}

export function logStatesExport(count: number, exportResult: ExportStateBoundariesResult): void {
  line('states', `${count.toLocaleString()} state/territory boundaries · ${exportResult.bulkUrl}`);
  cont(`per-state /us/state/{code}.json (${exportResult.shardCount.toLocaleString()} shards)`);
  cont('state browse /us/state/{code} + per-state county catalogs');
}

export function logZipExport(zipCount: number): void {
  line('zip', `${zipCount.toLocaleString()} ZCTA polygon files`);
  cont('one shape per ZIP · /us/zip/{zip}.json');
}

export function logCityExport(
  totalPlaces: number,
  stateCatalogs: readonly StatePlaceCatalog[],
  country: GlobeCdnCountry = 'us'
): void {
  const stateCount = stateCatalogs.length;
  const counts = stateCatalogs.map((s) => s.featureCount).filter((n) => n > 0);
  const min = counts.length ? Math.min(...counts) : 0;
  const max = counts.length ? Math.max(...counts) : 0;
  const avg = stateCount > 0 ? Math.round(totalPlaces / stateCount) : 0;

  const regionLabel = country === 'ca' ? 'province' : 'state';
  line(
    'city',
    `${totalPlaces.toLocaleString()} places · ${stateCount} ${regionLabel} catalogs`
  );
  cont(`per ${regionLabel} ${min.toLocaleString()}–${max.toLocaleString()} places (avg ${avg.toLocaleString()})`);
  cont(
    country === 'ca'
      ? 'shards /ca/place/{province}/{slug} + /ca/city/index.json'
      : 'shards /us/place/{state}/{slug} + cities-index.json catalogs'
  );
}

export function logH3CrosswalkExport(h3: ExportH3CrosswalkResult): void {
  const tiers = Object.entries(h3.tierCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([res, count]) => `r${res} ${count.toLocaleString()}`)
    .join(' · ');

  line(
    'cell',
    `ZIP↔H3 crosswalk · ${h3.shardCount.toLocaleString()} shards · ${Object.keys(h3.tierCounts).length} resolution tiers`
  );
  cont(`platform map grid (r1): ${h3.cellCount.toLocaleString()} cells · native ZIP index (r5)`);
  if (tiers) cont(tiers);
  cont('catalog /cell/index.json · shards /cell/r{N}/{cellId}');
}

export function logDmaExport(perMarketCount: number): void {
  line('dma', `${perMarketCount.toLocaleString()} Nielsen DMA shapes (per-market files)`);
  cont('/markets/dma/{slug}.json — slug mode & lookup');
  cont('viewport choropleth via /cell/{cellId}.json layers.dma');
}


export function logDmaRegionExport(regionCount: number): void {
  line('dma', `${regionCount} macro-region DMA shards`);
  cont('/markets/dma/regions/index.json — slug→region catalog + viewport routing');
  cont('/markets/dma/regions/{regionId}.json — regional shape bundles');
}


export function logCellLayerExport(bundleCount: number, totalBytes: number, catalogUrl: string): void {
  line(
    'cell',
    `${bundleCount.toLocaleString()} unified cell bundles · ${(totalBytes / 1_000_000).toFixed(2)} MB`
  );
  cont(`${catalogUrl} · /cell/{cellId}.json (layers.county, layers.dma)`);
}
