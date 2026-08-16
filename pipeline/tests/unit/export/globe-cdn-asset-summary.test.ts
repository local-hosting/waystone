import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  classifyGlobeCdnAssetPath,
  summarizeGlobeCdnBuild,
} from '../../../host/export/globe-cdn-asset-summary.js';

function touch(filePath: string, content = '{}'): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

describe('globe-cdn-asset-summary', () => {
  it('classifies CDN paths into asset groups', () => {
    expect(classifyGlobeCdnAssetPath('us/indexes/counties.json')).toBe('counties');
    expect(classifyGlobeCdnAssetPath('us/county/48453')).toBe('counties');
    expect(classifyGlobeCdnAssetPath('us/indexes/states.json')).toBe('states');
    expect(classifyGlobeCdnAssetPath('us/state/tx.json')).toBe('states');
    expect(classifyGlobeCdnAssetPath('us/zip/90210')).toBe('zip');
    expect(classifyGlobeCdnAssetPath('us/place/tx/austin')).toBe('city');
    expect(classifyGlobeCdnAssetPath('cell/83444c.json')).toBe('cell-bundles');
    expect(classifyGlobeCdnAssetPath('cell/layers/index.json')).toBe('cell-catalog');
    expect(classifyGlobeCdnAssetPath('cell/r5/81267fffff')).toBe('h3-crosswalk');
    expect(classifyGlobeCdnAssetPath('markets/dma/austin.json')).toBe('dma');
    expect(classifyGlobeCdnAssetPath('index.json')).toBe('browse-meta');
  });

  it('summarizes build output bytes by asset group', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-cdn-summary-'));

    touch(path.join(tmp, 'us/indexes/counties.json'), '{"features":[]}');
    touch(path.join(tmp, 'us/county/48453'), '{"type":"Feature"}');
    touch(path.join(tmp, 'us/state/tx.json'), '{"type":"Feature"}');
    touch(path.join(tmp, 'cell/83444c.json'), '{"layers":{}}');
    touch(path.join(tmp, 'cell/layers/index.json'), '{"count":1}');
    touch(path.join(tmp, 'index.json'), '{"version":2}');

    const summary = summarizeGlobeCdnBuild(tmp);

    expect(summary.totalFiles).toBe(6);
    expect(summary.totalBytes).toBeGreaterThan(0);
    expect(summary.groups.map((group) => group.id)).toEqual([
      'counties',
      'states',
      'cell-bundles',
      'cell-catalog',
      'browse-meta',
    ]);
    expect(summary.groups.find((group) => group.id === 'counties')).toMatchObject({
      files: 2,
    });
    expect(summary.groups.find((group) => group.id === 'cell-bundles')).toMatchObject({
      files: 1,
    });
  });
});
