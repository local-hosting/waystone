/**
 * Human-readable Globe CDN export summaries (per-layer breakdowns).
 */

import { c } from '../../src/pipeline/terminal-color.js';
import type { ExportH3CrosswalkResult } from '../../layers/cell/export-h3-crosswalk.js';
import type { ExportGeohashCrosswalkResult } from '../../layers/cell/export-geohash-crosswalk.js';
import type { GlobeCountry } from '../../../app/types/globe.js';
import type { StatePlaceCatalog } from '../../layers/city/export-census-places.js';
import type { ExportStateBoundariesResult } from '../../layers/state/export-state-boundaries.js';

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

export function logStatesExport(
  count: number,
  exportResult: ExportStateBoundariesResult,
  country: GlobeCountry = 'us'
): void {
  const shards = exportResult.shardCount > 0 ? exportResult.shardCount : count;

  switch (country) {
    case 'ca': {
      line(
        'states',
        `${count.toLocaleString()} provinces/territories · ${exportResult.bulkUrl}`
      );
      cont(
        `per division /country/ca/{province|territory}/{code}.json (${shards.toLocaleString()} shards)`
      );
      cont('browse /country/ca/province/{code} and /country/ca/territory/{code}');
      return;
    }
    case 'gb': {
      line('states', `${count.toLocaleString()} nations · ${exportResult.bulkUrl}`);
      cont(`per nation /country/gb/nation/{code}.json (${shards.toLocaleString()} shards)`);
      cont('browse /country/gb/nation/{code}');
      return;
    }
    case 'jp': {
      line('states', `${count.toLocaleString()} prefectures · ${exportResult.bulkUrl}`);
      cont(
        `per prefecture /country/jp/prefecture/{code}.json (${shards.toLocaleString()} shards)`
      );
      cont('browse /country/jp/prefecture/{code}');
      return;
    }
    default: {
      line('states', `${count.toLocaleString()} state boundaries · ${exportResult.bulkUrl}`);
      cont(`per state /country/us/state/{code}.json (${shards.toLocaleString()} shards)`);
      cont('state browse /country/us/state/{code} + per-state county catalogs');
    }
  }
}

export function logZipExport(zipCount: number): void {
  line('zip', `${zipCount.toLocaleString()} ZCTA polygon files`);
  cont('one shape per ZIP · /us/zip/{zip}.json');
}

export function logCityExport(
  totalPlaces: number,
  stateCatalogs: readonly StatePlaceCatalog[],
  country: GlobeCountry = 'us'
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
      ? 'shards /country/ca/province/{code}/city/{slug} + /ca/city/index.json'
      : 'shards /country/us/state/{state}/city/{slug} + cities-index.json catalogs'
  );
}

export function logH3CrosswalkExport(h3: ExportH3CrosswalkResult): void {
  if (h3.preserved) {
    line('h3', 'ZIP↔H3 crosswalk preserved (source unchanged)');
    return;
  }
  const tiers = Object.entries(h3.tierCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([res, count]) => `r${res} ${count.toLocaleString()}`)
    .join(' · ');

  line(
    'h3',
    `ZIP↔H3 crosswalk · ${h3.shardCount.toLocaleString()} shards · ${Object.keys(h3.tierCounts).length} resolution tiers`
  );
  cont(`platform map grid (r1): ${h3.cellCount.toLocaleString()} cells · native ZIP index (r5)`);
  if (tiers) cont(tiers);
  cont('catalog /h3/index.json · shards /h3/r{N}/{cellId}');
}

export function logDmaExport(perMarketCount: number): void {
  line('dma', `${perMarketCount.toLocaleString()} Nielsen DMA shapes (per-market files)`);
  cont('/country/us/dma/{slug}.json — slug mode & lookup');
  cont('viewport choropleth via /h3/{cellId}.json layers.dma');
}


export function logDmaRegionExport(regionCount: number): void {
  line('dma', `${regionCount} macro-region DMA shards`);
  cont('/country/us/dma/regions/index.json — slug→region catalog + viewport routing');
  cont('/country/us/dma/regions/{regionId}.json — regional shape bundles');
}


export function logCellLayerExport(
  bundleCount: number,
  totalBytes: number,
  catalogUrl: string,
  preserved = false
): void {
  if (preserved) {
    line('h3', `${bundleCount.toLocaleString()} unified cell bundles preserved (source unchanged)`);
    cont(`${catalogUrl}`);
    return;
  }
  line(
    'h3',
    `${bundleCount.toLocaleString()} unified cell bundles · ${(totalBytes / 1_000_000).toFixed(2)} MB`
  );
  cont(`${catalogUrl} · /h3/{cellId}.json (layers.county, layers.dma)`);
}


export function logGeohashCrosswalkExport(geohash: ExportGeohashCrosswalkResult): void {
  if (geohash.preserved) {
    line('geohash', 'ZIP↔geohash crosswalk preserved (source unchanged)');
    return;
  }
  const tiers = Object.entries(geohash.tierCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([precision, count]) => `p${precision} ${count.toLocaleString()}`)
    .join(' · ');

  line(
    'geohash',
    `ZIP↔geohash crosswalk · ${geohash.shardCount.toLocaleString()} shards · ${Object.keys(geohash.tierCounts).length} precision tiers`
  );
  cont(`platform map grid (p6): ${geohash.cellCount.toLocaleString()} cells · native ZIP index (p8)`);
  if (tiers) cont(tiers);
  cont('catalog /gh/index.json · shards /gh/p{N}/{geohash}');
}
