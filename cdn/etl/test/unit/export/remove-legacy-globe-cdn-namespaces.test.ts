import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { removeLegacyGlobeCdnNamespaces } from '../../../core/deploy/remove-legacy-globe-cdn-namespaces.js';

describe('removeLegacyGlobeCdnNamespaces', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('removes legacy geohash and cell trees', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-legacy-'));
    tmpDirs.push(root);
    fs.mkdirSync(path.join(root, 'geohash', 'p6'), { recursive: true });
    fs.mkdirSync(path.join(root, 'cell', 'r1'), { recursive: true });
    fs.mkdirSync(path.join(root, 'gh'), { recursive: true });
    fs.writeFileSync(path.join(root, 'gh', 'index.json'), '{}');

    removeLegacyGlobeCdnNamespaces(root);

    expect(fs.existsSync(path.join(root, 'geohash'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'cell'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'gh', 'index.json'))).toBe(true);
  });
});
