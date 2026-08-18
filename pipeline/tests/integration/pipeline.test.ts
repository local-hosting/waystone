import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { DEMOGRAPHICS_BUILD, GEOREF_BUILD } from '@doppler-group/fieldwise-shapes-build/paths';
import {
  censusCatalogItem,
  censusDmaItem,
  georefCatalogItem,
  georefCellItems,
  georefGlobalCrosswalkItems,
  listCensusCellIds,
  listCensusDmaSlugs,
  listGeorefCellIds,
} from '../../src/publish/read-build.js';
import { PLATFORM_LOCKER_KEYS } from '@doppler-group/fieldwise-shapes-build/lockers';
import { getStack, resolveStackIds, resolveStackOrder } from '../../src/stacks/definitions.js';

const builtGeoref = fs.existsSync(path.join(GEOREF_BUILD, 'catalog.json'));
const builtDemographics = fs.existsSync(path.join(DEMOGRAPHICS_BUILD, 'catalog.json'));

describe('integration stack registry', () => {
  it('orders demographics after georef', () => {
    const ordered = resolveStackOrder(['demographics-conus', 'us-geo-index']);
    expect(ordered.map((s) => s.id)).toEqual(['us-geo-index', 'demographics-conus']);
  });

  it('us-geo-index runs extract through validate', () => {
    expect(getStack('us-geo-index').compile).toEqual([
      'extract',
      'normalize',
      'crosswalk',
      'derive',
      'validate',
    ]);
  });

  it('demographics-conus depends on georef', () => {
    const stack = getStack('demographics-conus');
    expect(stack.dependsOn).toEqual(['us-geo-index']);
    expect(stack.compile).toEqual(['extract', 'shard', 'validate']);
  });

  it('resolveStackIds maps short names', () => {
    expect(resolveStackIds(undefined)).toEqual(['us-geo-index', 'demographics-conus']);
    expect(resolveStackIds('georef')).toEqual(['us-geo-index']);
    expect(resolveStackIds('fcc')).toEqual(['coverage-conus']);
  });
});

describe('integration publish read-build', () => {
  it('reads georef catalog manifest when build exists', { skip: !builtGeoref }, () => {
    const item = georefCatalogItem();
    expect(item.key).toBe(PLATFORM_LOCKER_KEYS.georefCatalog);
    const global = georefGlobalCrosswalkItems();
    expect(global.length).toBe(5);
    expect(global.some((item) => item.key === PLATFORM_LOCKER_KEYS.georefCrosswalkDmaRegion)).toBe(
      true
    );
  });

  it('builds georef cell shard with compact crosswalk key', { skip: !builtGeoref }, () => {
    const cellId = listGeorefCellIds({ limit: 1 })[0]!;
    const items = georefCellItems(cellId);
    expect(items).toHaveLength(1);
    const slice = items[0]!.value as Record<string, string[]>;
    expect(Object.keys(slice)).toEqual([cellId]);
  });

  it('reads census catalog when build exists', { skip: !builtDemographics }, () => {
    const item = censusCatalogItem();
    expect(item.key).toBe(PLATFORM_LOCKER_KEYS.censusCatalog);
  });

  it('lists compact census cell ids with limit', { skip: !builtDemographics }, () => {
    const ids = listCensusCellIds({ limit: 2 });
    expect(ids).toHaveLength(2);
    expect(ids.every((id) => !id.endsWith('fffff'))).toBe(true);
  });

  it('reads census DMA bundle when markets build exists', { skip: !builtDemographics }, () => {
    const marketsDir = path.join(DEMOGRAPHICS_BUILD, 'markets');
    if (!fs.existsSync(marketsDir)) {
      return;
    }
    const slug = listCensusDmaSlugs({ limit: 1 })[0]!;
    const item = censusDmaItem(slug);
    expect(item.key).toBe(PLATFORM_LOCKER_KEYS.censusDma);
    const payload = item.value as { zips: Record<string, unknown> };
    expect(Object.keys(payload.zips).length).toBeGreaterThan(0);
  });
});
