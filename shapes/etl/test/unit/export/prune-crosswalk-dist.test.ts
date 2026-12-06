import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  pruneStaleH3CellBundlesFromCatalog,
  pruneStaleH3CrosswalkTiersFromCatalog,
} from '../../../core/crosswalk/prune-crosswalk-dist.js';

describe('prune-crosswalk-dist', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    tempDirs.length = 0;
  });

  function makeTempRoot(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-prune-'));
    tempDirs.push(dir);
    return dir;
  }

  it('removes h3 crosswalk tier dirs not listed in h3/index.json', () => {
    const destRoot = makeTempRoot();
    const h3Dir = path.join(destRoot, 'h3');
    fs.mkdirSync(path.join(h3Dir, 'r5'), { recursive: true });
    fs.mkdirSync(path.join(h3Dir, 'r7'), { recursive: true });
    fs.writeFileSync(path.join(h3Dir, 'r7', 'stale.json'), '{}');
    fs.writeFileSync(
      path.join(h3Dir, 'index.json'),
      JSON.stringify({
        version: 2,
        tiers: [{ resolution: 5, cellCount: 1, index: '/h3/r5/index.json' }],
      })
    );

    const result = pruneStaleH3CrosswalkTiersFromCatalog(destRoot);
    expect(result.removedPaths).toHaveLength(1);
    expect(path.basename(result.removedPaths[0]!)).toBe('r7');
    expect(fs.existsSync(path.join(h3Dir, 'r5'))).toBe(true);
    expect(fs.existsSync(path.join(h3Dir, 'r7'))).toBe(false);
  });

  it('removes legacy flat h3/*.json bundles and keeps h3/index.json', () => {
    const destRoot = makeTempRoot();
    const h3Dir = path.join(destRoot, 'h3');
    fs.mkdirSync(h3Dir, { recursive: true });
    fs.writeFileSync(path.join(h3Dir, '84274d5.json'), '{}');
    fs.writeFileSync(path.join(h3Dir, 'index.json'), '{}');

    const result = pruneStaleH3CellBundlesFromCatalog(destRoot);
    expect(result.removedPaths).toHaveLength(1);
    expect(path.basename(result.removedPaths[0]!)).toBe('84274d5.json');
    expect(fs.existsSync(path.join(h3Dir, '84274d5.json'))).toBe(false);
    expect(fs.existsSync(path.join(h3Dir, 'index.json'))).toBe(true);
  });
});
