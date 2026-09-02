import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { crosswalkNeedsCompileForCdn } from '../../../core/crosswalk/ensure-crosswalk-for-cdn.js';

describe('crosswalkNeedsCompileForCdn', () => {
  let tmpDir: string | undefined;

  afterEach(() => {
    if (tmpDir) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = undefined;
    }
  });

  it('returns true when required crosswalk or shape artifacts are missing', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crosswalk-cdn-'));
    expect(crosswalkNeedsCompileForCdn(tmpDir)).toBe(true);
  });

  it('returns false when artifacts exist and county source is not newer', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crosswalk-cdn-'));
    const crosswalksDir = path.join(tmpDir, 'crosswalks');
    const shapesDir = path.join(tmpDir, 'shapes/counties');
    fs.mkdirSync(crosswalksDir, { recursive: true });
    fs.mkdirSync(shapesDir, { recursive: true });

    const now = Date.now();
    fs.writeFileSync(path.join(crosswalksDir, 'meta.json'), '{}');
    fs.writeFileSync(path.join(crosswalksDir, 'county-to-dma.json'), '{}');
    fs.writeFileSync(path.join(crosswalksDir, 'dma-region.json'), '{}');
    fs.writeFileSync(path.join(shapesDir, 'all.json'), '{"type":"FeatureCollection","features":[]}');

    const future = new Date(now + 60_000);
    fs.utimesSync(path.join(crosswalksDir, 'meta.json'), future, future);

    expect(crosswalkNeedsCompileForCdn(tmpDir)).toBe(false);
  });
});
