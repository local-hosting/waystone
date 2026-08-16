/**
 * Resolve which countries/layers to include in a dist/ build.
 */

import * as fs from 'fs';
import * as path from 'path';
import { canadaAdapterPaths } from '../../adapters/canada/paths.js';
import { GEOREF_BUILD } from '../repo-paths.js';
import { tryResolveGlobeCdnCountiesSrc } from './counties-source.js';

export type DistBuildScope = {
  includeUs: boolean;
  includeCanada: boolean;
  countiesSrc: string | null;
  /** Set when US layers were skipped automatically. */
  autoSkippedUs?: boolean;
};

export type ResolveDistBuildScopeOptions = {
  georefBuild?: string;
  countiesSrc?: string;
  skipUs?: boolean;
  canadaOnly?: boolean;
};

export function hasCanadaPlaceData(): boolean {
  const root = canadaAdapterPaths.places;
  if (!fs.existsSync(root)) return false;
  return fs.readdirSync(root, { withFileTypes: true }).some((entry) => {
    if (!entry.isDirectory()) return false;
    return fs.existsSync(path.join(root, entry.name, 'all.json'));
  });
}

export function resolveDistBuildScope(
  options: ResolveDistBuildScopeOptions = {}
): DistBuildScope {
  const georefBuild = options.georefBuild ?? GEOREF_BUILD;

  if (options.canadaOnly || options.skipUs) {
    if (!hasCanadaPlaceData()) {
      throw new Error(
        'dist build: Canada ingest required — run: yarn ingest:canada:qc (or yarn ingest:canada)'
      );
    }
    return { includeUs: false, includeCanada: true, countiesSrc: null };
  }

  const countiesSrc =
    options.countiesSrc && fs.existsSync(options.countiesSrc)
      ? options.countiesSrc
      : tryResolveGlobeCdnCountiesSrc(georefBuild);

  if (countiesSrc) {
    return {
      includeUs: true,
      includeCanada: hasCanadaPlaceData(),
      countiesSrc,
    };
  }

  if (hasCanadaPlaceData()) {
    return {
      includeUs: false,
      includeCanada: true,
      countiesSrc: null,
      autoSkippedUs: true,
    };
  }

  throw new Error(
    'dist build: no shapes to export — run yarn ingest:us:counties or yarn ingest:canada:qc'
  );
}
