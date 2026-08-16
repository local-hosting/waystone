/**
 * Build platform-h3 → build/platform-h3
 *
 * @deprecated Fieldwise-era H3 locker layout — not used by Trustbase publish or Globe CDN.
 *
 * Separate locker families (related H3 cell suffix):
 *   fw-platform-manifest
 *   fw-platform-crosswalks
 *   fw-platform-census-{cell}
 *   fw-platform-geo-h3-{cell}
 *   fw-platform-geo-counties-{cell}  (when counties centroid in cell)
 */

import * as fs from 'fs';
import * as path from 'path';
import { h3ToParent, validateH3 } from '@doppler-group/geokit';
import { loadCensusZipDemographics } from '../../census/load-zip-demographics.js';
import { compactH3CellId } from '../../lockers/index.js';
import {
  GEOREF_BUILD,
  H3_RES_CELL,
  H3_RES_LOCKER,
  PLATFORM_H3_BUILD,
  PLATFORM_LOCKER_MAX_BYTES,
} from '../../repo-paths.js';
import { ensureDir, readJson, writeJson } from '../../fs/io.js';
import { printSuccess } from '../../pipeline/section-box.js';
import { c } from '../../pipeline/terminal-color.js';
import { zipToH3ParentCell } from '../../georef/crosswalks.js';
import { buildPlatformH3GeoLayers } from './platform-h3-geo.js';
import {
  censusLockerName,
  PLATFORM_CROSSWALKS_LOCKER,
  PLATFORM_MANIFEST_LOCKER,
} from './platform-h3-names.js';

export {
  censusLockerName,
  geoLockerName,
  PLATFORM_CROSSWALKS_LOCKER,
  PLATFORM_GEO_PREFIX,
  PLATFORM_MANIFEST_LOCKER,
} from './platform-h3-names.js';
export type { PlatformGeoLayer } from './platform-h3-names.js';

export type PlatformH3ManifestV1 = {
  packageId: 'platform-h3';
  version: 2;
  description: string;
  cellResolution: number;
  lockerResolution: number;
  lockers: {
    manifest: string;
    crosswalks: string;
    census: string;
    geo: {
      h3: string;
      counties: string;
    };
  };
  census: {
    lockerCount: number;
    maxLockerBytes: number;
    overMaxBytes: number;
    cellCount: number;
    zipCount: number;
  };
  geo: {
    h3LockerCount: number;
    countiesLockerCount: number;
    maxLockerBytes: number;
    overMaxBytes: number;
  };
};

export type PlatformCensusCellPayload = {
  cell: string;
  cellResolution: number;
  zips: Record<string, Record<string, unknown>>;
};

export type PlatformCensusGroupPayload = {
  lockerCell: string;
  lockerResolution: number;
  cellResolution: number;
  cells: Record<string, { zips: Record<string, Record<string, unknown>> }>;
};

type ZipAttrs = Record<string, unknown>;

function stripH3(attrs: ZipAttrs): ZipAttrs {
  const { h3: _h3, ...rest } = attrs;
  return rest;
}

export function resolvePlatformLockerForPoint(
  cellId: string,
  zipToH3R5: Record<string, string>,
  lockerResolution: number = H3_RES_LOCKER
): { cell: string; lockerCell: string; censusLocker: string; geoH3Locker: string } | null {
  const full =
    cellId.length >= 15
      ? cellId
      : Object.values(zipToH3R5).find((h3) => compactH3CellId(h3) === compactH3CellId(cellId));
  if (!full || !validateH3(full)) return null;
  const cell = compactH3CellId(full);
  const lockerCell =
    lockerResolution === H3_RES_CELL
      ? cell
      : compactH3CellId(h3ToParent(full, lockerResolution));
  return {
    cell,
    lockerCell,
    censusLocker: censusLockerName(lockerCell),
    geoH3Locker: `fw-platform-geo-h3-${cell}`,
  };
}

function clearDir(dir: string): void {
  if (fs.existsSync(dir)) {
    for (const file of fs.readdirSync(dir)) {
      const p = path.join(dir, file);
      if (fs.statSync(p).isDirectory()) {
        for (const sub of fs.readdirSync(p)) {
          if (sub.endsWith('.json')) fs.unlinkSync(path.join(p, sub));
        }
      } else if (file.endsWith('.json')) {
        fs.unlinkSync(p);
      }
    }
  } else {
    ensureDir(dir);
  }
}

export function buildPlatformH3(options?: { lockerResolution?: number }): void {
  const lockerResolution = options?.lockerResolution ?? H3_RES_LOCKER;
  const singleCellLockers = lockerResolution === H3_RES_CELL;
  console.log(
    `  ${c.dim('output')}  ${PLATFORM_H3_BUILD} (census + geo layers, cell r${H3_RES_CELL}, locker r${lockerResolution})`
  );

  const zipToH3Path = path.join(GEOREF_BUILD, 'crosswalks/zip-to-h3-r5.json');
  if (!fs.existsSync(zipToH3Path)) {
    throw new Error('Run yarn build:georef first (missing zip-to-h3-r5 crosswalk)');
  }
  const zipToH3R5 = readJson<Record<string, string>>(zipToH3Path);
  const h3R5ToZipsPath = path.join(GEOREF_BUILD, 'crosswalks/h3-r5-to-zips.json');
  const h3R5ToZips = fs.existsSync(h3R5ToZipsPath)
    ? readJson<Record<string, string[]>>(h3R5ToZipsPath)
    : {};

  clearDir(path.join(PLATFORM_H3_BUILD, 'census'));
  clearDir(path.join(PLATFORM_H3_BUILD, 'geo'));

  const censusDir = path.join(PLATFORM_H3_BUILD, 'census');
  ensureDir(censusDir);

  const byLocker = new Map<string, Record<string, Record<string, ZipAttrs>>>();
  const zipToCell: Record<string, string> = {};
  const censusCells = new Set<string>();
  const seenZips = new Set<string>();
  let zipCount = 0;
  let missingCell = 0;
  let duplicateZips = 0;

  const zipRows = loadCensusZipDemographics();

  for (const [zip, attrs] of Object.entries(zipRows)) {
      if (seenZips.has(zip)) {
        duplicateZips++;
        continue;
      }
      const fullCell = zipToH3ParentCell(zip, undefined, zipToH3R5, H3_RES_CELL);
      if (!fullCell) {
        missingCell++;
        continue;
      }
      seenZips.add(zip);
      const cell = compactH3CellId(fullCell);
      censusCells.add(cell);
      const lockerKey = singleCellLockers
        ? cell
        : compactH3CellId(h3ToParent(fullCell, lockerResolution));

      let cells = byLocker.get(lockerKey);
      if (!cells) {
        cells = {};
        byLocker.set(lockerKey, cells);
      }
      if (!cells[cell]) cells[cell] = {};
      cells[cell][zip] = stripH3(attrs);
      zipToCell[zip] = cell;
      zipCount++;
  }

  let maxCensusBytes = 0;
  let censusOverMax = 0;

  for (const [lockerKey, cells] of byLocker) {
    let payload: PlatformCensusCellPayload | PlatformCensusGroupPayload;
    if (singleCellLockers) {
      const zips = cells[lockerKey] ?? Object.values(cells)[0] ?? {};
      payload = {
        cell: lockerKey,
        cellResolution: H3_RES_CELL,
        zips,
      };
    } else {
      const nested: Record<string, { zips: Record<string, ZipAttrs> }> = {};
      for (const [cell, zips] of Object.entries(cells)) {
        nested[cell] = { zips };
      }
      payload = {
        lockerCell: lockerKey,
        lockerResolution,
        cellResolution: H3_RES_CELL,
        cells: nested,
      };
    }

    const bytes = Buffer.byteLength(JSON.stringify(payload));
    maxCensusBytes = Math.max(maxCensusBytes, bytes);
    if (bytes > PLATFORM_LOCKER_MAX_BYTES) censusOverMax++;

    writeJson(path.join(censusDir, `${lockerKey}.json`), payload);
  }

  const countyToDmaPath = path.join(GEOREF_BUILD, 'crosswalks/county-to-dma.json');
  const crosswalksPayload = {
    zipToCell,
    zipToH3R5,
    h3R5ToZips,
    countyToDma: fs.existsSync(countyToDmaPath)
      ? readJson<Record<string, unknown>>(countyToDmaPath)
      : {},
  };
  writeJson(path.join(PLATFORM_H3_BUILD, 'crosswalks.json'), crosswalksPayload);

  const geoStats = buildPlatformH3GeoLayers(censusCells);

  const manifest: PlatformH3ManifestV1 = {
    packageId: 'platform-h3',
    version: 2,
    description: `CONUS platform: census + geo layers @ H3 r${H3_RES_CELL}. Separate lockers per layer; shared cell suffix.`,
    cellResolution: H3_RES_CELL,
    lockerResolution,
    lockers: {
      manifest: PLATFORM_MANIFEST_LOCKER,
      crosswalks: PLATFORM_CROSSWALKS_LOCKER,
      census: 'fw-platform-census-{cell}',
      geo: {
        h3: 'fw-platform-geo-h3-{cell}',
        counties: 'fw-platform-geo-counties-{cell}',
      },
    },
    census: {
      lockerCount: byLocker.size,
      maxLockerBytes: maxCensusBytes,
      overMaxBytes: censusOverMax,
      cellCount: censusCells.size,
      zipCount,
    },
    geo: {
      h3LockerCount: geoStats.h3Lockers,
      countiesLockerCount: geoStats.countyLockers,
      maxLockerBytes: geoStats.maxGeoBytes,
      overMaxBytes: geoStats.overMaxBytes,
    },
  };

  writeJson(path.join(PLATFORM_H3_BUILD, 'manifest.json'), manifest);

  const totalLockers =
    2 + byLocker.size + geoStats.h3Lockers + geoStats.countyLockers;
  const censusWarn =
    censusOverMax > 0
      ? ` ⚠ census: ${censusOverMax} lockers > ${PLATFORM_LOCKER_MAX_BYTES} B`
      : '';
  const geoWarn =
    geoStats.overMaxBytes > 0
      ? ` ⚠ geo: ${geoStats.overMaxBytes} lockers > ${PLATFORM_LOCKER_MAX_BYTES} B`
      : '';

  printSuccess(
    `platform-h3: ${totalLockers} lockers total` +
      ` (census ${byLocker.size}, geo-h3 ${geoStats.h3Lockers}, geo-counties ${geoStats.countyLockers}, manifest + crosswalks)`
  );
  console.log(
    `  ${c.dim('stats')}   census max ${(maxCensusBytes / 1024).toFixed(1)} KB | geo max ${(geoStats.maxGeoBytes / 1024).toFixed(1)} KB`
  );
  console.log(
    `  ${c.dim('rows')}    ${zipCount} ZIP rows, ${censusCells.size} cells` +
      (missingCell ? ` (${missingCell} skipped — no H3)` : '') +
      (duplicateZips ? ` (${duplicateZips} dup zips skipped)` : '') +
      censusWarn +
      geoWarn
  );
}
