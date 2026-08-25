import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  copyUsGeoIndexToDist,
  LEGACY_US_CROSSWALK_STEMS,
} from '../../../src/export/copy-us-geo-index-to-dist.js';

describe('copy-us-geo-index-to-dist', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    tempDirs.length = 0;
  });

  function makeTempRoot(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fw-copy-crosswalk-'));
    tempDirs.push(dir);
    return dir;
  }

  it('copies only legacy CDN crosswalk stems (no zip-h3-index)', () => {
    const destRoot = makeTempRoot();
    const crosswalkBuild = path.join(makeTempRoot(), 'us-geo-index');
    const crosswalksDir = path.join(crosswalkBuild, 'crosswalks');
    fs.mkdirSync(crosswalksDir, { recursive: true });

    for (const stem of [
      ...LEGACY_US_CROSSWALK_STEMS,
      'zip-to-h3-r5',
      'dma-to-counties',
      'dma-to-zips',
      'h3-r5-to-zips',
    ]) {
      fs.writeFileSync(path.join(crosswalksDir, `${stem}.json`), JSON.stringify({ [stem]: true }));
    }

    const result = copyUsGeoIndexToDist({ destRoot, crosswalkBuild });

    expect(result.crosswalkPaths.map((p) => path.basename(p)).sort()).toEqual(
      [...LEGACY_US_CROSSWALK_STEMS].map((s) => `${s}.json`).sort()
    );
    expect(fs.existsSync(result.zipH3IndexPath)).toBe(false);
    expect(fs.existsSync(path.join(destRoot, 'us/indexes/crosswalks/zip-to-h3-r5.json'))).toBe(
      false
    );
    expect(fs.existsSync(path.join(destRoot, 'us/indexes/crosswalks/dma-to-counties.json'))).toBe(
      false
    );
  });
});
