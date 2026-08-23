import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { exportH3Crosswalk } from '../../../src/export/export-h3-crosswalk.js';
import { PLATFORM_H3_CROSSWALK_TIERS } from '../../../src/h3-resolution.js';

describe('exportH3Crosswalk', () => {
  const tmpRoots: string[] = [];

  afterEach(() => {
    for (const root of tmpRoots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    tmpRoots.length = 0;
  });

  it('skips when crosswalk source is missing', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-h3-'));
    tmpRoots.push(destRoot);
    const result = exportH3Crosswalk({
      destRoot,
      georefBuild: path.join(destRoot, 'missing-georef'),
    });
    expect(result.skipped).toBe(true);
  });

  it('writes /cell/r{N} tiers rolled up from r5 index', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-h3-'));
    tmpRoots.push(destRoot);
    const georefBuild = path.join(destRoot, 'georef');
    const crosswalksDir = path.join(georefBuild, 'crosswalks');
    fs.mkdirSync(crosswalksDir, { recursive: true });
    fs.writeFileSync(
      path.join(crosswalksDir, 'h3-r5-to-zips.json'),
      JSON.stringify({
        '854cc50bfffffff': ['01009'],
        '854cc55bfffffff': ['02108'],
      })
    );

    const result = exportH3Crosswalk({ destRoot, georefBuild });
    expect(result.skipped).toBe(false);
    expect(result.tierCounts[1]).toBeGreaterThan(0);
    expect(result.tierCounts[2]).toBeGreaterThan(0);
    expect(result.tierCounts[3]).toBeGreaterThan(0);
    expect(result.tierCounts[4]).toBeGreaterThan(0);
    expect(result.tierCounts[5]).toBe(2);

    const catalog = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'cell/index.json'), 'utf8')
    ) as { version: number; tiers: Array<{ resolution: number }> };
    expect(catalog.version).toBe(2);
    expect(catalog.tiers.map((tier) => tier.resolution)).toEqual([
      ...PLATFORM_H3_CROSSWALK_TIERS,
    ]);

    for (const res of PLATFORM_H3_CROSSWALK_TIERS) {
      expect(fs.existsSync(path.join(destRoot, `cell/r${res}/index.json`))).toBe(true);
    }

    const r3Index = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'cell/r3/index.json'), 'utf8')
    ) as { cells: Array<{ id: string }> };
    const r3Shard = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'cell/r3', `${r3Index.cells[0]!.id}.json`), 'utf8')
    ) as { resolution: number; zips: string[] };
    expect(r3Shard.resolution).toBe(3);
    expect(r3Shard.zips.length).toBeGreaterThan(0);
  });
});
