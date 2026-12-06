import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canadaAdapterPaths } from '../../../adapters/canada/paths.js';
import { japanAdapterPaths } from '../../../adapters/japan/paths.js';
import { ukAdapterPaths } from '../../../adapters/uk/paths.js';
import {
  hasCanadaData,
  hasCanadaPlaceData,
  hasCanadaProvinceData,
  hasJapanData,
  hasUkData,
  resolveDistBuildScope,
} from '../../../core/publish/dist-build-scope.js';

const tmpDirs: string[] = [];
const originalCanadaStatesAll = canadaAdapterPaths.statesAll;
const originalCanadaPlaces = canadaAdapterPaths.places;
const originalUkStatesAll = ukAdapterPaths.statesAll;
const originalJapanStatesAll = japanAdapterPaths.statesAll;

afterEach(() => {
  vi.restoreAllMocks();
  Object.defineProperty(canadaAdapterPaths, 'statesAll', { value: originalCanadaStatesAll });
  Object.defineProperty(canadaAdapterPaths, 'places', { value: originalCanadaPlaces });
  Object.defineProperty(ukAdapterPaths, 'statesAll', { value: originalUkStatesAll });
  Object.defineProperty(japanAdapterPaths, 'statesAll', { value: originalJapanStatesAll });
  for (const dir of tmpDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

function isolateAdapterPaths(options: {
  canadaStatesAll?: string;
  canadaPlaces?: string;
  ukStatesAll?: string;
  japanStatesAll?: string;
}): void {
  Object.defineProperty(canadaAdapterPaths, 'statesAll', {
    value: options.canadaStatesAll ?? path.join(os.tmpdir(), `missing-ca-states-${Date.now()}`),
  });
  Object.defineProperty(canadaAdapterPaths, 'places', {
    value: options.canadaPlaces ?? path.join(os.tmpdir(), `missing-ca-places-${Date.now()}`),
  });
  Object.defineProperty(ukAdapterPaths, 'statesAll', {
    value: options.ukStatesAll ?? path.join(os.tmpdir(), `missing-uk-states-${Date.now()}`),
  });
  Object.defineProperty(japanAdapterPaths, 'statesAll', {
    value: options.japanStatesAll ?? path.join(os.tmpdir(), `missing-jp-states-${Date.now()}`),
  });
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

describe('resolveDistBuildScope', () => {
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
      expect(scope.includeUs).toBe(false);
      expect(scope.includeCanada).toBe(true);
      expect(scope.autoSkippedUs).toBe(true);
    }
  );

  it('throws when no country ingest is available', async () => {
    const countiesModule = await import('../../../layers/county/counties-source.js');
    vi.spyOn(countiesModule, 'tryResolveShapesCdnCountiesSrc').mockReturnValue(null);
    isolateAdapterPaths({});
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-none-'));
    tmpDirs.push(root);
    expect(() => resolveDistBuildScope({ usCrosswalkBuild: path.join(root, 'crosswalk-build') })).toThrow(
      /no shapes to export/i
    );
  });

  it('auto-selects UK when US and Canada ingest are missing', async () => {
    const countiesModule = await import('../../../layers/county/counties-source.js');
    vi.spyOn(countiesModule, 'tryResolveShapesCdnCountiesSrc').mockReturnValue(null);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-uk-only-'));
    tmpDirs.push(root);
    const ukStatesAll = path.join(root, 'uk', 'states', 'all.json');
    fs.mkdirSync(path.dirname(ukStatesAll), { recursive: true });
    fs.writeFileSync(ukStatesAll, '{"type":"FeatureCollection","features":[]}');
    isolateAdapterPaths({ ukStatesAll });
    const scope = resolveDistBuildScope({ usCrosswalkBuild: path.join(root, 'crosswalk-build') });
    expect(scope.includeUs).toBe(false);
    expect(scope.includeCanada).toBe(false);
    expect(scope.includeUk).toBe(true);
    expect(scope.includeJapan).toBe(false);
    expect(scope.autoSkippedUs).toBe(true);
  });

  it('auto-selects Japan when US, Canada, and UK ingest are missing', async () => {
    const countiesModule = await import('../../../layers/county/counties-source.js');
    vi.spyOn(countiesModule, 'tryResolveShapesCdnCountiesSrc').mockReturnValue(null);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-jp-only-'));
    tmpDirs.push(root);
    const japanStatesAll = path.join(root, 'japan', 'states', 'all.json');
    fs.mkdirSync(path.dirname(japanStatesAll), { recursive: true });
    fs.writeFileSync(japanStatesAll, '{"type":"FeatureCollection","features":[]}');
    isolateAdapterPaths({ japanStatesAll });
    const scope = resolveDistBuildScope({ usCrosswalkBuild: path.join(root, 'crosswalk-build') });
    expect(scope.includeUs).toBe(false);
    expect(scope.includeCanada).toBe(false);
    expect(scope.includeUk).toBe(false);
    expect(scope.includeJapan).toBe(true);
    expect(scope.autoSkippedUs).toBe(true);
  });
});

describe('hasCanadaPlaceData', () => {
  it.skipIf(!hasCanadaPlaceData())('is true when QC adapter places are ingested', () => {
    expect(hasCanadaPlaceData()).toBe(true);
  });
});

describe('hasCanadaData', () => {
  it('is true when province boundaries are ingested', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-ca-'));
    tmpDirs.push(root);
    const statesAll = path.join(root, 'states', 'all.json');
    fs.mkdirSync(path.dirname(statesAll), { recursive: true });
    fs.writeFileSync(statesAll, '{"type":"FeatureCollection","features":[]}');
    Object.defineProperty(canadaAdapterPaths, 'statesAll', { value: statesAll });
    expect(hasCanadaData()).toBe(true);
    expect(hasCanadaProvinceData()).toBe(true);
  });
});

describe('hasUkData', () => {
  it('is true when UK nation boundaries are ingested', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-uk-'));
    tmpDirs.push(root);
    const statesAll = path.join(root, 'states', 'all.json');
    fs.mkdirSync(path.dirname(statesAll), { recursive: true });
    fs.writeFileSync(statesAll, '{"type":"FeatureCollection","features":[]}');
    Object.defineProperty(ukAdapterPaths, 'statesAll', { value: statesAll });
    expect(hasUkData()).toBe(true);
  });
});

describe('hasJapanData', () => {
  it('is true when Japan prefecture boundaries are ingested', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-jp-'));
    tmpDirs.push(root);
    const statesAll = path.join(root, 'states', 'all.json');
    fs.mkdirSync(path.dirname(statesAll), { recursive: true });
    fs.writeFileSync(statesAll, '{"type":"FeatureCollection","features":[]}');
    Object.defineProperty(japanAdapterPaths, 'statesAll', { value: statesAll });
    expect(hasJapanData()).toBe(true);
  });
});
