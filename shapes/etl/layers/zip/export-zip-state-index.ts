/**
 * ZIP → state lookup index for globe browse (country/us/indexes/zip-state.json).
 */

import * as fs from 'fs';
import * as path from 'path';
import { censusAdapterPaths } from '../../adapters/census/paths.js';
import { groupZipCodesByStateFromZcta } from '../../src/census/zip-catalog.js';
import { writeJson, writeJsonIfStale } from '../../src/fs/io.js';
import { GLOBE_DEFAULT_COUNTRY, globeCountryRelPath } from '../../../app/paths-node.js';
import { resolveShapesCdnStatesSrc } from '../state/states-source.js';
import { US_CROSSWALK_BUILD } from '../../src/repo-paths.js';

export type ExportZipStateIndexOptions = {
  destRoot: string;
  zctaSrc?: string;
  statesSrc?: string;
  zipCodes?: Iterable<string>;
  sourceMtimeMs?: number;
};

export type ExportZipStateIndexResult = {
  written: boolean;
  zipCount: number;
  destFile: string;
};

export function resolveZipStateIndexPath(destRoot: string): string {
  return path.join(
    destRoot,
    globeCountryRelPath(GLOBE_DEFAULT_COUNTRY, 'indexes', 'zip-state.json')
  );
}

export function exportZipStateIndex(
  options: ExportZipStateIndexOptions
): ExportZipStateIndexResult {
  const zctaSrc = options.zctaSrc ?? censusAdapterPaths.zctaAll;
  const destFile = resolveZipStateIndexPath(options.destRoot);

  if (!fs.existsSync(zctaSrc)) {
    throw new Error(
      `missing ZCTA shapes at ${zctaSrc} — run: yarn ingest:us:zcta`
    );
  }

  let statesSrc = options.statesSrc;
  if (statesSrc == null) {
    try {
      statesSrc = resolveShapesCdnStatesSrc(US_CROSSWALK_BUILD);
    } catch {
      statesSrc = undefined;
    }
  }
  const zipFilter =
    options.zipCodes != null ? [...options.zipCodes] : undefined;
  const { zipState } = groupZipCodesByStateFromZcta(
    zctaSrc,
    zipFilter,
    statesSrc && fs.existsSync(statesSrc) ? { statesSrc } : undefined
  );
  const zipCount = Object.keys(zipState).length;

  if (zipCount === 0) {
    return { written: false, zipCount: 0, destFile };
  }

  const sourceMtimeMs = options.sourceMtimeMs ?? fs.statSync(zctaSrc).mtimeMs;
  if (sourceMtimeMs > 0) {
    writeJsonIfStale(destFile, zipState, sourceMtimeMs);
  } else {
    writeJson(destFile, zipState);
  }

  return {
    written: true,
    zipCount,
    destFile,
  };
}
