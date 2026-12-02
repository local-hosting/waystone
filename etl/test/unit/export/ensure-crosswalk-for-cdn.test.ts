import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { crosswalkNeedsCompileForCdn } from '../../../core/crosswalk/ensure-crosswalk-for-cdn.js';
import { resolveCountiesPathForBuild } from '../../../src/crosswalk/paths.js';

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

  it.skipIf(!fs.existsSync(resolveCountiesPathForBuild()))(
    'returns false when artifacts exist and county source is not newer',
    () => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'crosswalk-cdn-'));
      const usCrosswalkBuild = path.join(tmpDir, 'us-crosswalk');
      const h3IndexBuild = path.join(tmpDir, 'h3-index');
      const crosswalksDir = path.join(usCrosswalkBuild, 'crosswalks');
      const shapesDir = path.join(usCrosswalkBuild, 'shapes/counties');
      const h3CrosswalksDir = path.join(h3IndexBuild, 'crosswalks');
      fs.mkdirSync(crosswalksDir, { recursive: true });
      fs.mkdirSync(shapesDir, { recursive: true });
      fs.mkdirSync(h3CrosswalksDir, { recursive: true });

      fs.writeFileSync(path.join(h3CrosswalksDir, 'meta.json'), '{}');
      fs.writeFileSync(path.join(h3CrosswalksDir, 'h3-r5-to-zips.json'), '{}');
      fs.writeFileSync(path.join(crosswalksDir, 'meta.json'), '{}');
      fs.writeFileSync(path.join(crosswalksDir, 'county-to-dma.json'), '{}');
      fs.writeFileSync(path.join(crosswalksDir, 'dma-region.json'), '{}');
      fs.writeFileSync(path.join(shapesDir, 'all.json'), '{"type":"FeatureCollection","features":[]}');

      const future = new Date(Date.now() + 60_000);
      fs.utimesSync(path.join(crosswalksDir, 'county-to-dma.json'), future, future);

      expect(crosswalkNeedsCompileForCdn(usCrosswalkBuild, h3IndexBuild)).toBe(false);
    },
  );
});
