/**
 * Globe CDN GeoJSON gate — verify county + market shape payloads before publish.
 */

import * as fs from 'fs';
import * as path from 'path';
import { validateGeoJSON } from '@local-hosting/waystone/core/geojson';
import type {
  GlobeGeoJsonGateError,
  GlobeGeoJsonGateResult,
  GlobeShapeKind,
} from '../../../app/types/globe-gate.js';
import {
  assertRingVertexBudget,
  MAPLIBRE_RING_VERTEX_BUDGET,
  ringSelfIntersectionCount,
  STATE_OUTLINE_MAX_RING_POINTS,
} from '../publish/globe-shape-vertex-budget.js';
import {
  MULTIPOLYGON_STATE_CODES,
  stateOutlineGeometryStats,
} from '../../layers/state/build-state-boundaries.js';
import {
  globeCountryRelPath,
  globeProviderRelPath,
  NIELSEN_DMA_PROVIDER,
} from '../../../app/paths-node.js';
import { createProgressBar, progressEnabled } from '../../src/cli/progress.js';

const BOUNDARY_GEOMETRY_TYPES = new Set(['Polygon', 'MultiPolygon']);

export type ValidateShapesCdnShapeOptions = {
  requireNonEmpty?: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function assertBoundaryGeometry(geometry: unknown, label: string): string | null {
  const result = validateGeoJSON(geometry);
  if (!result.valid) {
    return result.error ?? `invalid geometry (${label})`;
  }
  if (!isRecord(geometry) || typeof geometry.type !== 'string') {
    return `invalid geometry (${label})`;
  }
  if (!BOUNDARY_GEOMETRY_TYPES.has(geometry.type)) {
    return `expected Polygon or MultiPolygon, got ${geometry.type}`;
  }
  return null;
}

function isPolygonOrMultiPolygon(geometry: unknown): geometry is import('geojson').Polygon | import('geojson').MultiPolygon {
  return (
    isRecord(geometry) &&
    typeof geometry.type === 'string' &&
    BOUNDARY_GEOMETRY_TYPES.has(geometry.type)
  );
}

function assertGeometryVertexBudget(geometry: unknown, label: string): string | null {
  if (!isPolygonOrMultiPolygon(geometry)) return null;
  return assertRingVertexBudget(geometry, label);
}

function extractMarketGeometry(raw: unknown): { geometry: unknown; slug?: string } | null {
  if (!isRecord(raw)) return null;

  if (raw.type === 'Feature') {
    return { geometry: raw.geometry, slug: readSlug(raw) };
  }

  if (raw.type === 'FeatureCollection') {
    const features = raw.features;
    if (!Array.isArray(features) || features.length !== 1) return null;
    const feature = features[0];
    if (!isRecord(feature)) return null;
    return { geometry: feature.geometry, slug: readSlug(feature) ?? readSlug(raw) };
  }

  if ('geometry' in raw) {
    return { geometry: raw.geometry, slug: readSlug(raw) };
  }

  if ('type' in raw && 'coordinates' in raw) {
    return { geometry: raw, slug: readSlug(raw) };
  }

  return null;
}

function readSlug(raw: Record<string, unknown>): string | undefined {
  if (typeof raw.slug === 'string') return raw.slug;
  if (isRecord(raw.properties) && typeof raw.properties.slug === 'string') {
    return raw.properties.slug;
  }
  return undefined;
}

export function validateShapesCdnCountiesDocument(
  raw: unknown,
  options: ValidateShapesCdnShapeOptions = {}
): string | null {
  const result = validateGeoJSON(raw);
  if (!result.valid) {
    return result.error ?? 'invalid counties FeatureCollection';
  }
  if (!isRecord(raw) || raw.type !== 'FeatureCollection' || !Array.isArray(raw.features)) {
    return 'counties must be a FeatureCollection';
  }
  if (options.requireNonEmpty !== false && raw.features.length === 0) {
    return 'counties FeatureCollection is empty';
  }

  for (let i = 0; i < raw.features.length; i++) {
    const feature = raw.features[i];
    if (!isRecord(feature)) {
      return `feature[${i}] is not an object`;
    }
    const geometryError = assertBoundaryGeometry(feature.geometry, `feature[${i}]`);
    if (geometryError) return geometryError;
  }

  return null;
}

function assertStateOutlineGeometry(geometry: unknown, stateCode: string): string | null {
  if (!isPolygonOrMultiPolygon(geometry)) return null;
  const stats = stateOutlineGeometryStats(geometry);
  if (stats.interiorRings > 0) {
    return `states ${stateCode} must not have interior rings (found ${stats.interiorRings})`;
  }
  if (!MULTIPOLYGON_STATE_CODES.has(stateCode) && stats.type !== 'Polygon') {
    return `states ${stateCode} must be a Polygon (found ${stats.type} with ${stats.parts} parts)`;
  }
  const rings =
    geometry.type === 'Polygon'
      ? [geometry.coordinates[0]]
      : geometry.coordinates.map((polygon) => polygon[0]);
  for (const ring of rings) {
    if (!ring?.length) continue;
    if (ring.length > STATE_OUTLINE_MAX_RING_POINTS * 2) continue;
    const crossings = ringSelfIntersectionCount(ring);
    if (crossings > 0) {
      return `states ${stateCode} ring self-intersects (${crossings} crossings)`;
    }
  }
  return null;
}

export function validateShapesCdnStatesDocument(
  raw: unknown,
  options: ValidateShapesCdnShapeOptions = {}
): string | null {
  const countiesError = validateShapesCdnCountiesDocument(raw, options);
  if (countiesError) return countiesError;
  if (!isRecord(raw) || !Array.isArray(raw.features)) return 'states must be a FeatureCollection';

  for (let i = 0; i < raw.features.length; i++) {
    const feature = raw.features[i];
    if (!isRecord(feature)) continue;
    const stateCode =
      isRecord(feature.properties) && typeof feature.properties.stateCode === 'string'
        ? feature.properties.stateCode
        : `feature[${i}]`;
    const vertexError = assertRingVertexBudget(
      feature.geometry as import('geojson').Polygon | import('geojson').MultiPolygon,
      `states ${stateCode}`,
      STATE_OUTLINE_MAX_RING_POINTS
    );
    if (vertexError) return vertexError;
    const outlineError = assertStateOutlineGeometry(feature.geometry, stateCode);
    if (outlineError) return outlineError;
  }

  return null;
}

export function validateShapesCdnStateShardDocument(raw: unknown): string | null {
  const result = validateGeoJSON(raw);
  if (!result.valid) {
    return result.error ?? 'invalid state boundary Feature';
  }
  if (!isRecord(raw) || raw.type !== 'Feature') {
    return 'state boundary shard must be a Feature';
  }
  const geometryError = assertBoundaryGeometry(raw.geometry, 'state boundary');
  if (geometryError) return geometryError;

  const stateCode =
    isRecord(raw.properties) && typeof raw.properties.stateCode === 'string'
      ? raw.properties.stateCode
      : 'state boundary';
  const outlineError = assertStateOutlineGeometry(raw.geometry, stateCode);
  if (outlineError) return outlineError;
  return assertGeometryVertexBudget(raw.geometry, `state ${stateCode}`);
}

export function validateShapesCdnCellCrosswalkShard(raw: unknown): string | null {
  if (!isRecord(raw)) {
    return 'cell crosswalk shard must be an object';
  }
  if (raw.version !== 1 && raw.version !== 2) {
    return 'cell crosswalk shard version must be 1 or 2';
  }
  if (typeof raw.resolution !== 'number' || !Number.isInteger(raw.resolution)) {
    return 'cell crosswalk resolution must be an integer';
  }
  if (typeof raw.cellId !== 'string' || raw.cellId.trim().length === 0) {
    return 'cell crosswalk cellId must be a non-empty string';
  }
  if (raw.zips !== undefined) {
    if (!Array.isArray(raw.zips)) {
      return 'cell crosswalk zips must be an array';
    }
    for (let i = 0; i < raw.zips.length; i++) {
      if (typeof raw.zips[i] !== 'string') {
        return `cell crosswalk zips[${i}] must be a string`;
      }
    }
  } else if (raw.version === 1) {
    return 'cell crosswalk zips must be an array';
  }
  return null;
}


export function validateShapesCdnGeohashCrosswalkShard(raw: unknown): string | null {
  if (!isRecord(raw)) {
    return 'geohash crosswalk shard must be an object';
  }
  if (raw.version !== 1) {
    return 'geohash crosswalk shard version must be 1';
  }
  if (typeof raw.precision !== 'number' || !Number.isInteger(raw.precision)) {
    return 'geohash crosswalk precision must be an integer';
  }
  if (typeof raw.geohash !== 'string' || raw.geohash.trim().length === 0) {
    return 'geohash crosswalk geohash must be a non-empty string';
  }
  if (!Array.isArray(raw.zips)) {
    return 'geohash crosswalk zips must be an array';
  }
  for (let i = 0; i < raw.zips.length; i++) {
    if (typeof raw.zips[i] !== 'string') {
      return `geohash crosswalk zips[${i}] must be a string`;
    }
  }
  return null;
}

export function validateShapesCdnMarketDocument(
  raw: unknown,
  options: ValidateShapesCdnShapeOptions = {}
): string | null {
  const parsed = extractMarketGeometry(raw);
  if (!parsed) {
    return 'market shape must include geometry (Feature, wrapper, or Geometry)';
  }

  const geometryError = assertBoundaryGeometry(parsed.geometry, 'market geometry');
  if (geometryError) return geometryError;

  if (options.requireNonEmpty !== false && isRecord(raw)) {
    if ('slug' in raw && typeof raw.slug !== 'string') {
      return 'market slug must be a string when present';
    }
    if ('name' in raw && typeof raw.name !== 'string') {
      return 'market name must be a string when present';
    }
  }

  return null;
}

function readJsonFile(filePath: string): unknown {
  const text = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`globe geojson gate: invalid JSON in ${filePath} — ${message}`);
  }
}

function validateShapeFile(
  filePath: string,
  kind: GlobeShapeKind,
  options: ValidateShapesCdnShapeOptions = {}
): GlobeGeoJsonGateError | null {
  const raw = readJsonFile(filePath);
  const message =
    kind === 'market'
      ? validateShapesCdnMarketDocument(raw, options)
      : kind === 'h3-crosswalk'
        ? validateShapesCdnCellCrosswalkShard(raw)
        : kind === 'geohash-crosswalk'
        ? validateShapesCdnGeohashCrosswalkShard(raw)
        : kind === 'states'
          ? validateShapesCdnStatesDocument(raw, options)
          : kind === 'state-shard'
            ? validateShapesCdnStateShardDocument(raw)
            : validateShapesCdnCountiesDocument(raw, options);

  if (!message) return null;
  return { path: filePath, kind, message };
}

const MARKET_BULK_SHAPE_FILE = 'all.json';

function listMarketShapeFiles(marketDir: string): string[] {
  if (!fs.existsSync(marketDir)) return [];
  return fs
    .readdirSync(marketDir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith('.json') &&
        entry.name !== 'index.json' &&
        entry.name !== MARKET_BULK_SHAPE_FILE &&
        !entry.name.startsWith('.')
    )
    .map((entry) => path.join(marketDir, entry.name));
}

function dmaMarketBundleFile(destRoot: string): string {
  return path.join(
    destRoot,
    globeProviderRelPath(NIELSEN_DMA_PROVIDER),
    MARKET_BULK_SHAPE_FILE
  );
}

function listCellCrosswalkFiles(destRoot: string): string[] {
  const files: string[] = [];
  const cellRoot = path.join(destRoot, 'h3');
  if (!fs.existsSync(cellRoot)) return files;
  for (const name of fs.readdirSync(cellRoot)) {
    if (!/^r\d+$/.test(name)) continue;
    const tierDir = path.join(cellRoot, name);
    for (const entry of fs.readdirSync(tierDir)) {
      if (entry === 'index.json' || entry.startsWith('.')) continue;
      files.push(path.join(tierDir, entry));
    }
  }
  return files;
}


function listGeohashCrosswalkFiles(destRoot: string): string[] {
  const files: string[] = [];
  const geohashRoot = path.join(destRoot, 'gh');
  if (!fs.existsSync(geohashRoot)) return files;
  for (const name of fs.readdirSync(geohashRoot)) {
    if (!/^p\d+$/.test(name)) continue;
    const tierDir = path.join(geohashRoot, name);
    for (const entry of fs.readdirSync(tierDir)) {
      if (entry === 'index.json' || entry.startsWith('.')) continue;
      files.push(path.join(tierDir, entry));
    }
  }
  return files;
}

function listDmaMarketShapeFiles(destRoot: string): string[] {
  const marketDir = path.join(
    destRoot,
    globeProviderRelPath(NIELSEN_DMA_PROVIDER)
  );
  return listMarketShapeFiles(marketDir);
}

function listStateBoundaryShardFiles(destRoot: string): string[] {
  const stateDir = path.join(destRoot, globeCountryRelPath('us', 'state'));
  if (!fs.existsSync(stateDir)) return [];
  return fs
    .readdirSync(stateDir)
    .filter((name) => /^[a-z]{2}\.json$/i.test(name))
    .map((name) => path.join(stateDir, name));
}

function listDmaRegionShardFiles(destRoot: string): string[] {
  const regionsDir = path.join(
    destRoot,
    globeProviderRelPath(NIELSEN_DMA_PROVIDER),
    'regions'
  );
  if (!fs.existsSync(regionsDir)) return [];
  return fs
    .readdirSync(regionsDir)
    .filter((name) => name.endsWith('.json') && name !== 'index.json')
    .map((name) => path.join(regionsDir, name));
}

export function runGlobeGeoJsonGate(options: {
  countiesFile: string;
  statesFile?: string;
  marketFiles: string[];
  maxErrors?: number;
}): GlobeGeoJsonGateResult {
  const errors: GlobeGeoJsonGateError[] = [];
  let checked = 0;
  const maxErrors = options.maxErrors ?? 20;

  const countiesError = validateShapeFile(options.countiesFile, 'counties');
  checked += 1;
  if (countiesError) errors.push(countiesError);

  if (options.statesFile) {
    const statesError = validateShapeFile(options.statesFile, 'states');
    checked += 1;
    if (statesError) errors.push(statesError);
  }

  for (const filePath of options.marketFiles) {
    if (errors.length >= maxErrors) break;
    const marketError = validateShapeFile(filePath, 'market');
    checked += 1;
    if (marketError) errors.push(marketError);
  }

  return { ok: errors.length === 0, checked, errors };
}

function verifyShapeFileBatch(
  label: string,
  filePaths: string[],
  kind: GlobeShapeKind,
  errors: GlobeGeoJsonGateError[],
  maxErrors: number
): number {
  const bar =
    filePaths.length > 0 && progressEnabled()
      ? createProgressBar({ label, total: filePaths.length, mode: 'count' })
      : null;
  let checked = 0;

  for (let index = 0; index < filePaths.length; index++) {
    if (errors.length >= maxErrors) break;
    const filePath = filePaths[index]!;
    const shapeError = validateShapeFile(filePath, kind);
    checked += 1;
    if (shapeError) errors.push(shapeError);
    if (bar) bar.set(index + 1);
  }

  if (bar) bar.done(`${checked.toLocaleString()} verified`);
  return checked;
}

export function runGlobeGeoJsonGateForBuild(
  destRoot: string,
  options: { maxErrors?: number; skipCrosswalkShards?: boolean } = {}
): GlobeGeoJsonGateResult {
  const countiesFile = path.join(destRoot, globeCountryRelPath('us', 'indexes', 'counties.json'));
  const statesFile = path.join(destRoot, globeCountryRelPath('us', 'indexes', 'states.json'));
  const skipCrosswalkShards = options.skipCrosswalkShards ?? false;
  const cellCrosswalkFiles = skipCrosswalkShards ? [] : listCellCrosswalkFiles(destRoot);
  const geohashCrosswalkFiles = skipCrosswalkShards ? [] : listGeohashCrosswalkFiles(destRoot);
  const dmaMarketFiles = listDmaMarketShapeFiles(destRoot);
  const errors: GlobeGeoJsonGateError[] = [];
  let checked = 0;
  const maxErrors = options.maxErrors ?? 20;

  const baseGate = runGlobeGeoJsonGate({
    countiesFile,
    statesFile,
    marketFiles: [],
    maxErrors,
  });
  errors.push(...baseGate.errors);
  checked += baseGate.checked;

  checked += verifyShapeFileBatch('gate h3', cellCrosswalkFiles, 'h3-crosswalk', errors, maxErrors);
  checked += verifyShapeFileBatch(
    'gate geohash',
    geohashCrosswalkFiles,
    'geohash-crosswalk',
    errors,
    maxErrors
  );

  for (const filePath of dmaMarketFiles) {
    if (errors.length >= maxErrors) break;
    const marketError = validateShapeFile(filePath, 'market');
    checked += 1;
    if (marketError) errors.push(marketError);
  }

  for (const filePath of listDmaRegionShardFiles(destRoot)) {
    if (errors.length >= maxErrors) break;
    const regionError = validateShapeFile(filePath, 'counties');
    checked += 1;
    if (regionError) {
      errors.push({
        ...regionError,
        kind: 'market',
        message: `dma region shard: ${regionError.message}`,
      });
    }
  }

  const dmaBundleFile = dmaMarketBundleFile(destRoot);
  if (fs.existsSync(dmaBundleFile)) {
    const bundleError = validateShapeFile(dmaBundleFile, 'counties');
    checked += 1;
    if (bundleError) {
      errors.push({ ...bundleError, kind: 'market', message: `dma bundle: ${bundleError.message}` });
    }
  }

  return { ok: errors.length === 0, checked, errors };
}

export function runGlobeGeoJsonGateForSources(options: {
  countiesFile: string;
  maxErrors?: number;
}): GlobeGeoJsonGateResult {
  return runGlobeGeoJsonGate({
    countiesFile: options.countiesFile,
    marketFiles: [],
    maxErrors: options.maxErrors,
  });
}

export function assertGlobeGeoJsonGate(result: GlobeGeoJsonGateResult): void {
  if (result.ok) return;

  const lines = result.errors.map((error) => `  - ${error.path}: ${error.message}`);
  throw new Error(
    `globe geojson gate failed (${result.errors.length} invalid of ${result.checked} checked)\n${lines.join('\n')}`
  );
}

export { MAPLIBRE_RING_VERTEX_BUDGET, maxRingVertexCount } from '../publish/globe-shape-vertex-budget.js';

/** @deprecated Use assertGlobeGeoJsonGate */
export const assertShapesCdnGeoJsonGate = assertGlobeGeoJsonGate;
/** @deprecated Use runGlobeGeoJsonGate */
export const runShapesCdnGeoJsonGate = runGlobeGeoJsonGate;
/** @deprecated Use runGlobeGeoJsonGateForBuild */
export const runShapesCdnGeoJsonGateForBuild = runGlobeGeoJsonGateForBuild;
/** @deprecated Use runGlobeGeoJsonGateForSources */
export const runShapesCdnGeoJsonGateForSources = runGlobeGeoJsonGateForSources;
