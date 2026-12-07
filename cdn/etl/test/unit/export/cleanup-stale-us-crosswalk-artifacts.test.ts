import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  cleanupStaleUsCrosswalkArtifacts,
  US_CROSSWALK_STALE_CROSSWALK_STEMS,
} from '../../../core/crosswalk/cleanup-stale-us-crosswalk-artifacts.js';

describe('cleanupStaleUsCrosswalkArtifacts', () => {
  const tempRoots: string[] = [];

  afterEach(() => {
    for (const root of tempRoots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    tempRoots.length = 0;
  });

  function makeRoot(): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'waystone-us-geo-cleanup-'));
    tempRoots.push(root);
    return root;
  }

  it('removes h3-index crosswalk stems from us-crosswalk without touching US tables', () => {
    const root = makeRoot();
    const usCrosswalkBuild = path.join(root, 'data/compile/us-crosswalk');
    const crosswalksDir = path.join(usCrosswalkBuild, 'crosswalks');
    fs.mkdirSync(crosswalksDir, { recursive: true });

    for (const stem of [...US_CROSSWALK_STALE_CROSSWALK_STEMS, 'zip-to-h3-r5', 'county-to-dma']) {
      fs.writeFileSync(path.join(crosswalksDir, `${stem}.json`), '{}');
    }

    const result = cleanupStaleUsCrosswalkArtifacts({ usCrosswalkBuild, pipelineRoot: root });

    expect(result.removedCrosswalkFiles).toHaveLength(US_CROSSWALK_STALE_CROSSWALK_STEMS.length);
    expect(fs.existsSync(path.join(crosswalksDir, 'zip-to-h3-r5.json'))).toBe(true);
    expect(fs.existsSync(path.join(crosswalksDir, 'county-to-dma.json'))).toBe(true);
    expect(fs.existsSync(path.join(crosswalksDir, 'meta.json'))).toBe(false);
  });

  it('dry-run reports paths without deleting files', () => {
    const root = makeRoot();
    const usCrosswalkBuild = path.join(root, 'us-crosswalk');
    const stale = path.join(usCrosswalkBuild, 'crosswalks/meta.json');
    fs.mkdirSync(path.dirname(stale), { recursive: true });
    fs.writeFileSync(stale, '{}');

    const result = cleanupStaleUsCrosswalkArtifacts({
      usCrosswalkBuild,
      pipelineRoot: root,
      dryRun: true,
    });

    expect(result.removedCrosswalkFiles).toEqual([stale]);
    expect(fs.existsSync(stale)).toBe(true);
  });

  it('removes legacy build/us-crosswalk under pipeline root', () => {
    const root = makeRoot();
    const legacyRoot = path.join(root, 'build/us-crosswalk');
    fs.mkdirSync(path.join(legacyRoot, 'crosswalks'), { recursive: true });

    const result = cleanupStaleUsCrosswalkArtifacts({
      usCrosswalkBuild: path.join(root, 'compile/us-crosswalk'),
      pipelineRoot: root,
    });

    expect(result.removedLegacyRoots).toEqual([legacyRoot]);
    expect(fs.existsSync(legacyRoot)).toBe(false);
  });
});
