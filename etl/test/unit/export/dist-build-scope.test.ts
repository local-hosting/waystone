import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasCanadaPlaceData,
  resolveDistBuildScope,
} from '../../../core/publish/dist-build-scope.js';

describe('resolveDistBuildScope', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  function writeCanadaQc(root: string): void {
    const places = path.join(root, 'places', 'qc');
    fs.mkdirSync(places, { recursive: true });
    fs.writeFileSync(
      path.join(places, 'all.json'),
      JSON.stringify({ type: 'FeatureCollection', features: [] })
    );
  }

  function writeUsCounties(usCrosswalkBuild: string, countiesSrc?: string): string {
    const counties = countiesSrc ?? path.join(usCrosswalkBuild, 'shapes/counties/all.json');
    fs.mkdirSync(path.dirname(counties), { recursive: true });
    fs.writeFileSync(
      counties,
      JSON.stringify({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { fips: '48453', countyName: 'Travis' },
            geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
          },
        ],
      })
    );
    return counties;
  }

  it('selects US when county shapes exist', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-us-'));
    tmpDirs.push(root);
    const usCrosswalkBuild = path.join(root, 'crosswalk-build');
    const countiesSrc = writeUsCounties(usCrosswalkBuild);

    const scope = resolveDistBuildScope({ usCrosswalkBuild, countiesSrc });
    expect(scope.includeUs).toBe(true);
    expect(scope.countiesSrc).toBe(countiesSrc);
  });

  it.skipIf(!hasCanadaPlaceData())(
    'auto-selects Canada when US counties are missing but adapter QC places exist',
    async () => {
      const countiesModule = await import('../../../layers/county/counties-source.js');
      vi.spyOn(countiesModule, 'tryResolveShapesCdnCountiesSrc').mockReturnValue(null);
      const scope = resolveDistBuildScope({ usCrosswalkBuild: path.join(os.tmpdir(), 'missing-crosswalk') });
      vi.restoreAllMocks();
      expect(scope.includeUs).toBe(false);
      expect(scope.includeCanada).toBe(true);
      expect(scope.autoSkippedUs).toBe(true);
    }
  );

  it.skipIf(hasCanadaPlaceData())('throws when neither US nor Canada ingest is available', async () => {
    const countiesModule = await import('../../../layers/county/counties-source.js');
    vi.spyOn(countiesModule, 'tryResolveShapesCdnCountiesSrc').mockReturnValue(null);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-none-'));
    tmpDirs.push(root);
    expect(() => resolveDistBuildScope({ usCrosswalkBuild: path.join(root, 'crosswalk-build') })).toThrow(
      /no shapes to export/i
    );
    vi.restoreAllMocks();
  });
});

describe('hasCanadaPlaceData', () => {
  it.skipIf(!hasCanadaPlaceData())('is true when QC adapter places are ingested', () => {
    expect(hasCanadaPlaceData()).toBe(true);
  });
});
