import * as fs from 'fs';
import * as path from 'path';
import { useTempDirCleanup } from '../../helpers/temp-dirs.js';
import { describe, expect, it } from 'vitest';
import {
  classifyGlobeAssetPath,
  summarizeGlobeBuild,
} from '../../../core/publish/globe-asset-summary.js';

function touch(filePath: string, content = '{}'): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

describe('globe-asset-summary', () => {
  const mkdtemp = useTempDirCleanup('globe-cdn-summary-');


  it('classifies CDN paths into asset groups', () => {
    expect(classifyGlobeAssetPath('country/us/indexes/counties.json')).toBe('counties');
    expect(classifyGlobeAssetPath('country/us/county/48453')).toBe('counties');
    expect(classifyGlobeAssetPath('country/us/indexes/states.json')).toBe('states');
    expect(classifyGlobeAssetPath('country/us/state/tx.json')).toBe('states');
    expect(classifyGlobeAssetPath('country/us/zip/90210')).toBe('zip');
    expect(classifyGlobeAssetPath('country/us/state/tx/city/austin')).toBe('city');
    expect(classifyGlobeAssetPath('cell/83444c.json')).toBe('h3-bundles');
    expect(classifyGlobeAssetPath('h3/83444cfffff.json')).toBe('h3-bundles');
    expect(classifyGlobeAssetPath('h3/layers/index.json')).toBe('cell-catalog');
    expect(classifyGlobeAssetPath('h3/r0/8029ffff.json')).toBe('h3-crosswalk');
    expect(classifyGlobeAssetPath('gh/p6/9q8yyk.json')).toBe('geohash-crosswalk');
    expect(classifyGlobeAssetPath('gh/index.json')).toBe('geohash-crosswalk');
    expect(classifyGlobeAssetPath('cell/layers/index.json')).toBe('cell-catalog');
    expect(classifyGlobeAssetPath('cell/r5/81267fffff.json')).toBe('h3-crosswalk');
    expect(classifyGlobeAssetPath('country/us/dma/austin.json')).toBe('dma');
    expect(classifyGlobeAssetPath('country/us/dma/austin.json')).toBe('dma');
    expect(classifyGlobeAssetPath('index.json')).toBe('browse-meta');
  });

  it('summarizes build output bytes by asset group', () => {
    const tmp = mkdtemp();

    touch(path.join(tmp, 'country/us/indexes/counties.json'), '{"features":[]}');
    touch(path.join(tmp, 'country/us/county/48453'), '{"type":"Feature"}');
    touch(path.join(tmp, 'country/us/state/tx.json'), '{"type":"Feature"}');
    touch(path.join(tmp, 'cell/83444c.json'), '{"layers":{}}');
    touch(path.join(tmp, 'cell/layers/index.json'), '{"count":1}');
    touch(path.join(tmp, 'index.json'), '{"version":2}');

    const summary = summarizeGlobeBuild(tmp);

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
