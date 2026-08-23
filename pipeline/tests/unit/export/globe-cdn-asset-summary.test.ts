import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  classifyShapesCdnAssetPath,
  summarizeShapesCdnBuild,
} from '../../../src/export/globe-cdn-asset-summary.js';

function touch(filePath: string, content = '{}'): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

describe('globe-cdn-asset-summary', () => {
  it('classifies CDN paths into asset groups', () => {
    expect(classifyShapesCdnAssetPath('us/indexes/counties.json')).toBe('counties');
    expect(classifyShapesCdnAssetPath('us/county/48453')).toBe('counties');
    expect(classifyShapesCdnAssetPath('us/indexes/states.json')).toBe('states');
    expect(classifyShapesCdnAssetPath('us/state/tx.json')).toBe('states');
    expect(classifyShapesCdnAssetPath('us/zip/90210')).toBe('zip');
    expect(classifyShapesCdnAssetPath('us/place/tx/austin')).toBe('city');
    expect(classifyShapesCdnAssetPath('cell/83444c.json')).toBe('cell-bundles');
    expect(classifyShapesCdnAssetPath('cell/layers/index.json')).toBe('cell-catalog');
    expect(classifyShapesCdnAssetPath('cell/r5/81267fffff.json')).toBe('h3-crosswalk');
    expect(classifyShapesCdnAssetPath('markets/dma/austin.json')).toBe('dma');
    expect(classifyShapesCdnAssetPath('index.json')).toBe('browse-meta');
  });

  it('summarizes build output bytes by asset group', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-cdn-summary-'));

    touch(path.join(tmp, 'us/indexes/counties.json'), '{"features":[]}');
    touch(path.join(tmp, 'us/county/48453'), '{"type":"Feature"}');
    touch(path.join(tmp, 'us/state/tx.json'), '{"type":"Feature"}');
    touch(path.join(tmp, 'cell/83444c.json'), '{"layers":{}}');
    touch(path.join(tmp, 'cell/layers/index.json'), '{"count":1}');
    touch(path.join(tmp, 'index.json'), '{"version":2}');

    const summary = summarizeShapesCdnBuild(tmp);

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
