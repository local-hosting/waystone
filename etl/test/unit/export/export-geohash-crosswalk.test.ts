import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { exportGeohashCrosswalk } from '../../../layers/cell/export-geohash-crosswalk.js';
const TEST_GEOHASH_TIERS = [4, 5, 6, 7, 8, 9, 10] as const;

describe('exportGeohashCrosswalk', () => {
  const tmpRoots: string[] = [];

  afterEach(() => {
    for (const root of tmpRoots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    tmpRoots.length = 0;
  });

  it('skips when crosswalk source is missing', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-geohash-'));
    tmpRoots.push(destRoot);
    const result = exportGeohashCrosswalk({
      destRoot,
      crosswalkBuild: path.join(destRoot, 'missing-crosswalk'),
    });
    expect(result.skipped).toBe(true);
  });

  it('writes /gh/p{N} tiers rolled up from H3 r5 index', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-geohash-'));
    tmpRoots.push(destRoot);
    const crosswalkBuild = path.join(destRoot, 'crosswalk-build');
    const crosswalksDir = path.join(crosswalkBuild, 'crosswalks');
    fs.mkdirSync(crosswalksDir, { recursive: true });
    fs.writeFileSync(
      path.join(crosswalksDir, 'h3-r5-to-zips.json'),
      JSON.stringify({
        '854cc50bfffffff': ['01009'],
        '854cc55bfffffff': ['02108'],
      })
    );

    const result = exportGeohashCrosswalk({ destRoot, crosswalkBuild, tiers: TEST_GEOHASH_TIERS });
    expect(result.skipped).toBe(false);
    expect(result.tierCounts[4]).toBeGreaterThan(0);
    expect(result.tierCounts[5]).toBeGreaterThan(0);
    expect(result.tierCounts[6]).toBeGreaterThan(0);
    expect(result.tierCounts[7]).toBeGreaterThan(0);
    expect(result.tierCounts[8]).toBeGreaterThan(2);
    expect(result.tierCounts[4]).toBeLessThan(result.tierCounts[8]);

    const catalog = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'gh/index.json'), 'utf8')
    ) as { version: number; tiers: Array<{ precision: number }> };
    expect(catalog.version).toBe(2);
    expect(catalog.tiers.map((tier) => tier.precision)).toEqual([
      ...TEST_GEOHASH_TIERS,
    ]);

    for (const precision of TEST_GEOHASH_TIERS) {
      expect(fs.existsSync(path.join(destRoot, `gh/p${precision}/index.json`))).toBe(true);
    }

    const p6Index = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'gh/p6/index.json'), 'utf8')
    ) as { cells: Array<{ id: string }> };
    const p6Shard = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'gh/p6', `${p6Index.cells[0]!.id}.json`), 'utf8')
    ) as { precision: number; zips: string[] };
    expect(p6Shard.precision).toBe(6);
    expect(p6Shard.zips.length).toBeGreaterThan(0);
  });
});
