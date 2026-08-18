import { describe, expect, it } from 'vitest';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { fccAdapterPaths } from '../../../adapters/fcc/paths.js';
import { nielsenAdapterPaths } from '../../../adapters/nielsen/paths.js';
import { getAdapterPaths } from '../../../src/adapters/index.js';
import { GEO_PIPELINE_ROOT } from '../../../src/repo-paths.js';

describe('adapter path APIs', () => {
  it('colocates census data, staging, compile, and deliver under adapters/census', () => {
    expect(censusAdapterPaths.root).toBe(`${GEO_PIPELINE_ROOT}/adapters/census`);
    expect(censusAdapterPaths.data).toBe(`${censusAdapterPaths.root}/data`);
    expect(censusAdapterPaths.staging).toBe(`${censusAdapterPaths.root}/staging`);
    expect(censusAdapterPaths.tiger).toBe(`${censusAdapterPaths.staging}/tiger`);
    expect(censusAdapterPaths.compileBuild).toBe(`${censusAdapterPaths.root}/build`);
    expect(censusAdapterPaths.georefBuild).toBe(`${censusAdapterPaths.compileBuild}/us-geo-index`);
    expect(censusAdapterPaths.demographicsBuild).toBe(
      `${censusAdapterPaths.compileBuild}/demographics-conus`
    );
    expect(censusAdapterPaths.deliverBuild).toMatch(/(\/deliver\/build|fieldwise-shapes\/dist)$/);
  });

  it('colocates fcc data and staging under adapters/fcc', () => {
    expect(fccAdapterPaths.data).toBe(`${GEO_PIPELINE_ROOT}/adapters/fcc/data`);
    expect(fccAdapterPaths.stagingFixed).toBe(`${fccAdapterPaths.staging}/fixed`);
  });

  it('colocates nielsen data and deliver under adapters/nielsen', () => {
    expect(nielsenAdapterPaths.data).toBe(`${GEO_PIPELINE_ROOT}/adapters/nielsen/data`);
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${nielsenAdapterPaths.root}/deliver/dist`);
  });

  it('exposes registry lookup by adapter id', () => {
    expect(getAdapterPaths('nielsen')).toBe(nielsenAdapterPaths);
    expect(getAdapterPaths('census').data).toBe(censusAdapterPaths.data);
  });
});
