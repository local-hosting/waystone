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

export function assertGlobeCdnBrowseIndexesExist(
  destRoot: string,
  extraIndexes: readonly string[] = []
): void {
  const missing: string[] = [];
  for (const rel of [...GLOBE_CDN_REQUIRED_BROWSE_INDEXES, ...extraIndexes]) {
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
