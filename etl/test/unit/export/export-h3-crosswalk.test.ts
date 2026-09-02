import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { exportH3Crosswalk } from '../../../layers/cell/export-h3-crosswalk.js';
const TEST_H3_TIERS = [0, 1, 2, 3, 4, 5, 6] as const;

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
      crosswalkBuild: path.join(destRoot, 'missing-crosswalk'),
    });
    expect(result.skipped).toBe(true);
  });

  it('writes /h3/r{N} tiers rolled up from r5 index', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-h3-'));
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

    const result = exportH3Crosswalk({ destRoot, crosswalkBuild, tiers: TEST_H3_TIERS });
    expect(result.skipped).toBe(false);
    expect(result.tierCounts[0]).toBeGreaterThan(0);
    expect(result.tierCounts[1]).toBeGreaterThan(0);
    expect(result.tierCounts[2]).toBeGreaterThan(0);
    expect(result.tierCounts[3]).toBeGreaterThan(0);
    expect(result.tierCounts[4]).toBeGreaterThan(0);
    expect(result.tierCounts[5]).toBe(2);
    expect(result.tierCounts[6]).toBe(14);

    const catalog = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'h3/index.json'), 'utf8')
    ) as { version: number; tiers: Array<{ resolution: number }> };
    expect(catalog.version).toBe(2);
    expect(catalog.tiers.map((tier) => tier.resolution)).toEqual([
      ...TEST_H3_TIERS,
    ]);

    for (const res of TEST_H3_TIERS) {
      expect(fs.existsSync(path.join(destRoot, `h3/r${res}/index.json`))).toBe(true);
    }

    const r3Index = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'h3/r3/index.json'), 'utf8')
    ) as { cells: Array<{ id: string }> };
    const r3Shard = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'h3/r3', `${r3Index.cells[0]!.id}.json`), 'utf8')
    ) as { resolution: number; zips: string[] };
    expect(r3Shard.resolution).toBe(3);
    expect(r3Shard.zips.length).toBeGreaterThan(0);
  });

  it('preserves existing output when source is unchanged', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-h3-preserve-'));
    tmpRoots.push(destRoot);
    const crosswalkBuild = path.join(destRoot, 'crosswalk-build');
    const crosswalksDir = path.join(crosswalkBuild, 'crosswalks');
    fs.mkdirSync(crosswalksDir, { recursive: true });
    const srcPath = path.join(crosswalksDir, 'h3-r5-to-zips.json');
    fs.writeFileSync(
      srcPath,
      JSON.stringify({
        '854cc50bfffffff': ['01009'],
      })
    );

    const first = exportH3Crosswalk({ destRoot, crosswalkBuild, tiers: TEST_H3_TIERS });
    expect(first.preserved).not.toBe(true);

    const shardPath = path.join(destRoot, 'h3/r5/854cc50b.json');
    const shardMtime = fs.statSync(shardPath).mtimeMs;
    fs.utimesSync(srcPath, new Date(shardMtime - 5_000), new Date(shardMtime - 5_000));

    const second = exportH3Crosswalk({ destRoot, crosswalkBuild, tiers: TEST_H3_TIERS });
    expect(second.preserved).toBe(true);
    expect(second.shardCount).toBe(first.shardCount);
  });
  it('resumes incomplete tiers when catalog exists but a tier index is missing', () => {
    const destRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cdn-h3-resume-'));
    tmpRoots.push(destRoot);
    const crosswalkBuild = path.join(destRoot, 'crosswalk-build');
    const crosswalksDir = path.join(crosswalkBuild, 'crosswalks');
    fs.mkdirSync(crosswalksDir, { recursive: true });
    const srcPath = path.join(crosswalksDir, 'h3-r5-to-zips.json');
    fs.writeFileSync(
      srcPath,
      JSON.stringify({
        '854cc50bfffffff': ['01009'],
        '854cc55bfffffff': ['02108'],
      })
    );

    const tiers = [0, 1, 2] as const;
    const first = exportH3Crosswalk({ destRoot, crosswalkBuild, tiers });
    expect(first.skipped).toBe(false);
    expect(fs.existsSync(path.join(destRoot, 'h3/r2/index.json'))).toBe(true);

    fs.unlinkSync(path.join(destRoot, 'h3/r2/index.json'));
    const catalogPath = path.join(destRoot, 'h3/index.json');
    fs.utimesSync(catalogPath, new Date(Date.now() + 60_000), new Date(Date.now() + 60_000));

    const second = exportH3Crosswalk({ destRoot, crosswalkBuild, tiers });
    expect(second.preserved).not.toBe(true);
    expect(fs.existsSync(path.join(destRoot, 'h3/r2/index.json'))).toBe(true);
    expect(second.tierCounts[2]).toBe(first.tierCounts[2]);
  });

});
