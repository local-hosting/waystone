import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  copyUsCrosswalkToDist,
  US_CROSSWALK_CDN_STEMS,
} from '../../../core/crosswalk/copy-us-crosswalk-to-dist.js';

describe('copy-us-crosswalk-to-dist', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    tempDirs.length = 0;
  });

  function makeTempRoot(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-copy-crosswalk-'));
    tempDirs.push(dir);
    return dir;
  }

  it('copies US CDN crosswalk stems and zip-h3-index from h3-index', () => {
    const destRoot = makeTempRoot();
    const usCrosswalkBuild = path.join(makeTempRoot(), 'us-crosswalk');
    const h3IndexBuild = path.join(makeTempRoot(), 'h3-index');
    const crosswalksDir = path.join(usCrosswalkBuild, 'crosswalks');
    const geoCrosswalksDir = path.join(h3IndexBuild, 'crosswalks');
    fs.mkdirSync(crosswalksDir, { recursive: true });
    fs.mkdirSync(geoCrosswalksDir, { recursive: true });

    for (const stem of [...US_CROSSWALK_CDN_STEMS, 'zip-to-h3-r5', 'dma-to-counties', 'dma-to-zips']) {
      fs.writeFileSync(path.join(crosswalksDir, `${stem}.json`), JSON.stringify({ [stem]: true }));
    }
    fs.writeFileSync(
      path.join(geoCrosswalksDir, 'h3-r5-to-zips.json'),
      JSON.stringify({ '854cc50bfffffff': ['01009'] })
    );

    const result = copyUsCrosswalkToDist({ destRoot, usCrosswalkBuild, h3IndexBuild });

    expect(result.crosswalkPaths.map((p) => path.basename(p)).sort()).toEqual(
      [...US_CROSSWALK_CDN_STEMS].map((s) => `${s}.json`).sort()
    );
    expect(fs.existsSync(result.zipH3IndexPath)).toBe(true);
    const zipH3 = JSON.parse(fs.readFileSync(result.zipH3IndexPath, 'utf8')) as Record<string, unknown>;
    expect(Object.keys(zipH3).length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(destRoot, 'us/indexes/crosswalks/zip-to-h3-r5.json'))).toBe(
      false
    );
    expect(fs.existsSync(path.join(destRoot, 'us/indexes/crosswalks/dma-to-counties.json'))).toBe(
      false
    );
  });
});
