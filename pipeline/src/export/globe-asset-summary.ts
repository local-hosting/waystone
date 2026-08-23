/**
 * Summarize on-disk Globe build output by asset group.
 */

import * as fs from 'fs';
import * as path from 'path';
import { formatBytes } from '../pipeline/log.js';
import { c } from '../pipeline/terminal-color.js';

export type GlobeAssetGroupId =
  | 'counties'
  | 'states'
  | 'zip'
  | 'city'
  | 'cell-bundles'
  | 'cell-catalog'
  | 'h3-crosswalk'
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
  'cell-bundles',
  'cell-catalog',
  'h3-crosswalk',
  'dma',
  'venues',
  'browse-meta',
];

const GROUP_LABELS: Record<GlobeAssetGroupId, string> = {
  counties: 'counties',
  states: 'states',
  zip: 'zip',
  city: 'city',
  'cell-bundles': 'cell bundles',
  'cell-catalog': 'cell catalog',
  'h3-crosswalk': 'H3 crosswalk',
  dma: 'dma',
  venues: 'venues',
  'browse-meta': 'browse / meta',
};

function normalizeRelPath(relPath: string): string {
  return relPath.split(path.sep).join('/');
}

export function classifyGlobeAssetPath(relPath: string): GlobeAssetGroupId {
  const rel = normalizeRelPath(relPath);
  if (rel.startsWith('us/indexes/counties') || rel.startsWith('us/county/')) {
    return 'counties';
  }
  if (rel.startsWith('us/indexes/states') || rel.startsWith('us/state/')) {
    return 'states';
  }
  if (rel.startsWith('us/zip/')) return 'zip';
  if (rel.startsWith('us/place/')) return 'city';
  if (rel.startsWith('us/venues/')) return 'venues';
  if (rel.startsWith('markets/dma/')) return 'dma';
  if (rel.startsWith('cell/layers/')) return 'cell-catalog';
  if (/^cell\/r\d+\/[0-9a-f]+\.json$/.test(rel) || /^cell\/r\d+\/[0-9a-f]+$/.test(rel) || rel === 'cell/index.json') return 'h3-crosswalk';
  if (/^cell\/[^/]+\.json$/.test(rel)) return 'cell-bundles';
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
      `${' '.repeat(12)}${c.dim(group.label.padEnd(16))}${group.files.toLocaleString()} files · ${formatBytes(group.bytes)}`
    );
  }
  return summary;
}
