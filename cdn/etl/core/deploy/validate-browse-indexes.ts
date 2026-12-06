import * as fs from 'fs';
import * as path from 'path';

/** Browse index files that must exist after every CDN export. */
export const WAYSTONE_SHAPES_REQUIRED_BROWSE_INDEXES = [
  '/index.json',
  '/country/us/index.json',
  '/country/us/county/index.json',
  '/country/us/state/index.json',
  '/country/us/city/index.json',
  '/country/us/zip/index.json',
] as const;

export const WAYSTONE_SHAPES_CANADA_BROWSE_INDEXES = [
  '/index.json',
  '/country/ca/index.json',
  '/country/ca/city/index.json',
] as const;

export const WAYSTONE_SHAPES_UK_BROWSE_INDEXES = [
  '/index.json',
  '/country/gb/index.json',
  '/country/gb/layer/nation/index.json',
] as const;

export const WAYSTONE_SHAPES_JAPAN_BROWSE_INDEXES = [
  '/index.json',
  '/country/jp/index.json',
  '/country/jp/prefecture/index.json',
] as const;

export function resolveRequiredBrowseIndexes(options: {
  includeUs?: boolean;
  includeCanada?: boolean;
  includeUk?: boolean;
  includeJapan?: boolean;
  includeZips?: boolean;
  includeCities?: boolean;
}): string[] {
  const indexes: string[] = ['/index.json'];
  if (options.includeUs) {
    indexes.push('/country/us/index.json', '/country/us/county/index.json', '/country/us/state/index.json');
    if (options.includeZips) indexes.push('/country/us/zip/index.json');
    if (options.includeCities) indexes.push('/country/us/city/index.json');
  }
  if (options.includeCanada) {
    indexes.push('/country/ca/index.json', '/country/ca/city/index.json');
  }
  if (options.includeUk) {
    indexes.push('/country/gb/index.json', '/country/gb/layer/nation/index.json');
  }
  if (options.includeJapan) {
    indexes.push('/country/jp/index.json', '/country/jp/prefecture/index.json');
  }
  return indexes;
}

export function assertShapesCdnBrowseIndexesExist(
  destRoot: string,
  extraIndexes: readonly string[] = [],
  options: {
    country?: 'us' | 'ca';
    requiredIndexes?: readonly string[];
  } = {}
): void {
  const required =
    options.requiredIndexes ??
    (options.country === 'ca'
      ? WAYSTONE_SHAPES_CANADA_BROWSE_INDEXES
      : WAYSTONE_SHAPES_REQUIRED_BROWSE_INDEXES);
  const missing: string[] = [];
  for (const rel of [...required, ...extraIndexes]) {
    const filePath = path.join(destRoot, rel.replace(/^\//, ''));
    if (!fs.existsSync(filePath)) {
      missing.push(rel);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `globe dist browse gate failed — missing indexes: ${missing.join(', ')}`
    );
  }
}
