import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { isDestOlderThan, writeJsonIfStale } from '../../../src/fs/io.js';
import { writeGeoJsonFeatureShards } from '../../../layers/cell/export-shards.js';

describe('dist incremental writes', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('skips shard writes when dest is newer than source mtime', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-inc-'));
    tmpDirs.push(root);
    const destDir = path.join(root, 'place');
    fs.mkdirSync(destDir, { recursive: true });
  fs.writeFileSync(path.join(destDir, 'montreal'), '{"type":"Feature"}\n');
    const destMtime = Date.now() + 5_000;

    const result = writeGeoJsonFeatureShards(
      destDir,
      [{ type: 'Feature', properties: { slug: 'montreal' } }],
      (props) => String(props?.slug ?? ''),
      { sourceMtimeMs: destMtime - 10_000 }
    );

    expect(result.written).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it('writeJsonIfStale preserves fresh json', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-inc-json-'));
    tmpDirs.push(root);
    const filePath = path.join(root, 'index.json');
    writeJsonIfStale(filePath, { version: 1 }, Date.now() - 60_000);
    const mtime = fs.statSync(filePath).mtimeMs;
    const wrote = writeJsonIfStale(filePath, { version: 2 }, mtime - 1_000);
    expect(wrote).toBe(false);
    expect(JSON.parse(fs.readFileSync(filePath, 'utf8'))).toEqual({ version: 1 });
  });

  it('isDestOlderThan returns true when dest missing', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-inc-missing-'));
    tmpDirs.push(root);
    expect(isDestOlderThan(path.join(root, 'missing.json'), Date.now())).toBe(true);
  });
});
