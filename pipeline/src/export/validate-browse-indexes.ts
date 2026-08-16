import * as fs from 'fs';
import * as path from 'path';

/** Browse index files that must exist after every CDN export. */
export const GLOBE_CDN_REQUIRED_BROWSE_INDEXES = [
  '/index.json',
  '/us/index.json',
  '/us/county/index.json',
  '/us/state/index.json',
  '/us/city/index.json',
  '/us/zip/index.json',
] as const;

export const GLOBE_CDN_CANADA_BROWSE_INDEXES = [
  '/index.json',
  '/ca/index.json',
  '/ca/city/index.json',
] as const;

export function assertGlobeCdnBrowseIndexesExist(
  destRoot: string,
  extraIndexes: readonly string[] = [],
  options: { country?: 'us' | 'ca' } = {}
): void {
  const required =
    options.country === 'ca'
      ? GLOBE_CDN_CANADA_BROWSE_INDEXES
      : GLOBE_CDN_REQUIRED_BROWSE_INDEXES;
  const missing: string[] = [];
  for (const rel of [...required, ...extraIndexes]) {
    const filePath = path.join(destRoot, rel.replace(/^\//, ''));
    if (!fs.existsSync(filePath)) {
      missing.push(rel);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `globe cdn browse gate failed — missing indexes: ${missing.join(', ')}`
    );
  }
}
