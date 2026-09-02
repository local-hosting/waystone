/**
 * Summarize on-disk Globe build output by asset group.
 */

import * as fs from 'fs';
import * as path from 'path';
import { formatBytes } from '../../src/pipeline/log.js';
import { c } from '../../src/pipeline/terminal-color.js';

export type GlobeAssetGroupId =
  | 'counties'
  | 'states'
  | 'zip'
  | 'city'
  | 'h3-bundles'
  | 'cell-catalog'
  | 'h3-crosswalk'
  | 'geohash-crosswalk'
  | 'dma'
  | 'venues'
  | 'browse-meta';

export type GlobeAssetGroupSummary = {
  id: GlobeAssetGroupId;
  label: string;
  files: number;
  bytes: number;
};

export type GlobeBuildSummary = {
  groups: GlobeAssetGroupSummary[];
  totalFiles: number;
  totalBytes: number;
};

const GROUP_ORDER: GlobeAssetGroupId[] = [
  'counties',
  'states',
  'zip',
  'city',
  'h3-bundles',
  'cell-catalog',
  'h3-crosswalk',
  'geohash-crosswalk',
  'dma',
  'venues',
  'browse-meta',
];

const GROUP_LABELS: Record<GlobeAssetGroupId, string> = {
  counties: 'counties',
  states: 'states',
  zip: 'zip',
  city: 'city',
  'h3-bundles': 'cell bundles',
  'cell-catalog': 'cell catalog',
  'h3-crosswalk': 'H3 crosswalk',
  'geohash-crosswalk': 'geohash crosswalk',
  dma: 'dma',
  venues: 'venues',
  'browse-meta': 'browse / meta',
};

function normalizeRelPath(relPath: string): string {
  return relPath.split(path.sep).join('/');
}

export function classifyGlobeAssetPath(relPath: string): GlobeAssetGroupId {
  const rel = normalizeRelPath(relPath);
  if (rel.startsWith('country/us/indexes/counties') || rel.startsWith('country/us/county/')) {
    return 'counties';
  }
  if (/^country\/us\/state\/[a-z]{2}\/city\/[^/]+$/.test(rel)) return 'city';
  if (/^country\/ca\/(?:province|territory)\/[a-z]{2}\/city\/[^/]+$/.test(rel)) return 'city';
  if (rel.startsWith('country/us/indexes/states') || rel.startsWith('country/us/state/')) {
    return 'states';
  }
  if (rel.startsWith('country/us/zip/')) return 'zip';
  if (rel.startsWith('country/us/venues/')) return 'venues';
  if (rel.startsWith('country/ca/')) return 'city';
  if (rel.startsWith('country/us/dma/')) return 'dma';
  if (rel.startsWith('cell/layers/') || rel.startsWith('h3/layers/')) return 'cell-catalog';
  if (
    /^h3\/r\d+\/[0-9a-f]+/.test(rel) ||
    rel === 'h3/index.json' ||
    /^cell\/r\d+\/[0-9a-f]+/.test(rel) ||
    rel === 'cell/index.json'
  ) {
    return 'h3-crosswalk';
  }
  if (
    /^gh\/p\d+\/[0-9b-hjkmnp-z]+/.test(rel) ||
    rel === 'gh/index.json'
  ) {
    return 'geohash-crosswalk';
  }
  if (/^h3\/[0-9a-f]+\.json$/.test(rel) || /^cell\/[^/]+\.json$/.test(rel)) {
    return 'h3-bundles';
  }
  return 'browse-meta';
}

function walkFiles(dir: string, onFile: (relPath: string, bytes: number) => void): void {
  if (!fs.existsSync(dir)) return;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      const relPath = path.relative(dir, fullPath);
      onFile(relPath, fs.statSync(fullPath).size);
    }
  }
}

export function summarizeGlobeBuild(destRoot: string): GlobeBuildSummary {
  const totals = new Map<GlobeAssetGroupId, { files: number; bytes: number }>();
  for (const id of GROUP_ORDER) {
    totals.set(id, { files: 0, bytes: 0 });
  }

  let totalFiles = 0;
  let totalBytes = 0;

  walkFiles(destRoot, (relPath, bytes) => {
    const group = classifyGlobeAssetPath(relPath);
    const bucket = totals.get(group);
    if (!bucket) return;
    bucket.files += 1;
    bucket.bytes += bytes;
    totalFiles += 1;
    totalBytes += bytes;
  });

  const groups = GROUP_ORDER.map((id) => {
    const bucket = totals.get(id) ?? { files: 0, bytes: 0 };
    return {
      id,
      label: GROUP_LABELS[id],
      files: bucket.files,
      bytes: bucket.bytes,
    };
  }).filter((group) => group.files > 0);

  return { groups, totalFiles, totalBytes };
}

export function printGlobeAssetSummary(destRoot: string): GlobeBuildSummary {
  const summary = summarizeGlobeBuild(destRoot);
  if (summary.totalFiles === 0) return summary;

  console.log(`  ${c.cyan('size'.padEnd(18))}${summary.totalFiles.toLocaleString()} files · ${formatBytes(summary.totalBytes)}`);
  for (const group of summary.groups) {
    console.log(
      `${' '.repeat(12)}${c.dim((group.label ?? group.id).padEnd(16))}${group.files.toLocaleString()} files · ${formatBytes(group.bytes)}`
    );
  }
  return summary;
}
