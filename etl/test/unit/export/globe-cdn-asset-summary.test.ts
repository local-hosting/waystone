import * as fs from 'fs';
import * as path from 'path';
import { useTempDirCleanup } from '../../helpers/temp-dirs.js';
import { describe, expect, it } from 'vitest';
import {
  classifyShapesCdnAssetPath,
  summarizeShapesCdnBuild,
} from '../../../core/publish/globe-cdn-asset-summary.js';

function touch(filePath: string, content = '{}'): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

describe('globe-cdn-asset-summary', () => {
  const mkdtemp = useTempDirCleanup('globe-cdn-summary-');


  it('classifies CDN paths into asset groups', () => {
    expect(classifyShapesCdnAssetPath('country/us/indexes/counties.json')).toBe('counties');
    expect(classifyShapesCdnAssetPath('country/us/county/48453')).toBe('counties');
    expect(classifyShapesCdnAssetPath('country/us/indexes/states.json')).toBe('states');
    expect(classifyShapesCdnAssetPath('country/us/state/tx.json')).toBe('states');
    expect(classifyShapesCdnAssetPath('country/us/zip/90210')).toBe('zip');
    expect(classifyShapesCdnAssetPath('country/us/state/tx/city/austin')).toBe('city');
    expect(classifyShapesCdnAssetPath('cell/83444c.json')).toBe('h3-bundles');
    expect(classifyShapesCdnAssetPath('cell/layers/index.json')).toBe('cell-catalog');
    expect(classifyShapesCdnAssetPath('cell/r5/81267fffff.json')).toBe('h3-crosswalk');
    expect(classifyShapesCdnAssetPath('country/us/dma/austin.json')).toBe('dma');
    expect(classifyShapesCdnAssetPath('country/us/dma/austin.json')).toBe('dma');
    expect(classifyShapesCdnAssetPath('index.json')).toBe('browse-meta');
  });

  it('summarizes build output bytes by asset group', () => {
    const tmp = mkdtemp();

    touch(path.join(tmp, 'country/us/indexes/counties.json'), '{"features":[]}');
    touch(path.join(tmp, 'country/us/county/48453'), '{"type":"Feature"}');
    touch(path.join(tmp, 'country/us/state/tx.json'), '{"type":"Feature"}');
    touch(path.join(tmp, 'cell/83444c.json'), '{"layers":{}}');
    touch(path.join(tmp, 'cell/layers/index.json'), '{"count":1}');
    touch(path.join(tmp, 'index.json'), '{"version":2}');

    const summary = summarizeShapesCdnBuild(tmp);

    expect(summary.totalFiles).toBe(6);
    expect(summary.totalBytes).toBeGreaterThan(0);
    expect(summary.groups.map((group) => group.id)).toEqual([
      'counties',
      'states',
      'h3-bundles',
      'cell-catalog',
      'browse-meta',
    ]);
    expect(summary.groups.find((group) => group.id === 'counties')).toMatchObject({
      files: 2,
    });
    expect(summary.groups.find((group) => group.id === 'h3-bundles')).toMatchObject({
      files: 1,
    });
  });
});
