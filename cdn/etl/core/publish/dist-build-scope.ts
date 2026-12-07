/**
 * Resolve which countries/layers to include in a dist/ build.
 */

import * as fs from 'fs';
import * as path from 'path';
import { canadaAdapterPaths } from '../../adapters/canada/paths.js';
import { japanAdapterPaths } from '../../adapters/japan/paths.js';
import { ukAdapterPaths } from '../../adapters/uk/paths.js';
import { US_CROSSWALK_BUILD } from '../../src/repo-paths.js';
import { tryResolveShapesCdnCountiesSrc } from '../../layers/county/counties-source.js';

export type DistBuildScope = {
  includeUs: boolean;
  includeCanada: boolean;
  includeUk: boolean;
  includeJapan: boolean;
  countiesSrc: string | null;
  /** Set when US layers were skipped automatically. */
  autoSkippedUs?: boolean;
};

export type ResolveDistBuildScopeOptions = {
  usCrosswalkBuild?: string;
  countiesSrc?: string;
  skipUs?: boolean;
  canadaOnly?: boolean;
};

export function hasCanadaProvinceData(): boolean {
  return fs.existsSync(canadaAdapterPaths.statesAll);
}

export function hasCanadaPlaceData(): boolean {
  const root = canadaAdapterPaths.places;
  if (!fs.existsSync(root)) return false;
  return fs.readdirSync(root, { withFileTypes: true }).some((entry) => {
    if (!entry.isDirectory()) return false;
    return fs.existsSync(path.join(root, entry.name, 'all.json'));
  });
}

/** Province/territory boundaries and/or CSD place shards under data/ingest/canada/. */

export function hasUkNationData(): boolean {
  return fs.existsSync(ukAdapterPaths.statesAll);
}

export function hasUkData(): boolean {
  return hasUkNationData();
}

export function hasJapanPrefectureData(): boolean {
  return fs.existsSync(japanAdapterPaths.statesAll);
}

export function hasJapanData(): boolean {
  return hasJapanPrefectureData();
}

export function hasCanadaData(): boolean {
  return hasCanadaProvinceData() || hasCanadaPlaceData();
}

export function resolveDistBuildScope(
  options: ResolveDistBuildScopeOptions = {}
): DistBuildScope {
  const usCrosswalkBuild = options.usCrosswalkBuild ?? US_CROSSWALK_BUILD;

  if (options.canadaOnly || options.skipUs) {
    if (!hasCanadaProvinceData()) {
      throw new Error(
        'dist build: Canada ingest required — run: yarn ingest:canada:provinces (and yarn ingest:canada:places for CSD shards)'
      );
    }
    return {
      includeUs: false,
      includeCanada: true,
      includeUk: false,
      includeJapan: false,
      countiesSrc: null,
    };
  }

  const countiesSrc =
    options.countiesSrc && fs.existsSync(options.countiesSrc)
      ? options.countiesSrc
      : tryResolveShapesCdnCountiesSrc(usCrosswalkBuild);

  if (countiesSrc) {
    return {
      includeUs: true,
      includeCanada: hasCanadaData(),
      includeUk: hasUkData(),
      includeJapan: hasJapanData(),
      countiesSrc,
    };
  }

  if (hasCanadaData()) {
    return {
      includeUs: false,
      includeCanada: true,
      includeUk: hasUkData(),
      includeJapan: hasJapanData(),
      countiesSrc: null,
      autoSkippedUs: true,
    };
  }

  if (hasUkData()) {
    return {
      includeUs: false,
      includeCanada: false,
      includeUk: true,
      includeJapan: hasJapanData(),
      countiesSrc: null,
      autoSkippedUs: true,
    };
  }

  if (hasJapanData()) {
    return {
      includeUs: false,
      includeCanada: false,
      includeUk: false,
      includeJapan: true,
      countiesSrc: null,
      autoSkippedUs: true,
    };
  }

  throw new Error(
    'dist build: no shapes to export — run yarn ingest:us:counties, yarn shapes sync canada-pr, yarn shapes sync uk-nations, or yarn shapes sync japan-prefectures'
  );
}
