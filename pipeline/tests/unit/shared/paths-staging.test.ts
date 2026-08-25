import { describe, expect, it } from 'vitest';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { fccAdapterPaths } from '../../../adapters/fcc/paths.js';
import { canadaAdapterPaths } from '../../../adapters/canada/paths.js';
import { nielsenAdapterPaths } from '../../../adapters/nielsen/paths.js';
import { enrichmentAdapterPaths } from '../../../adapters/enrichment/paths.js';
import { getAdapterPaths } from '../../../src/adapters/index.js';
import { GEO_PIPELINE_ROOT } from '../../../src/repo-paths.js';
import { resolveFieldwiseDataHome } from '../../../src/pipeline/workspace/data-home.js';

const home = resolveFieldwiseDataHome();

describe('adapter path APIs', () => {
  it('uses FIELDWISE_DATA_HOME for ingest, shapes compile, and CDN dist', () => {
    expect(censusAdapterPaths.root).toBe(`${GEO_PIPELINE_ROOT}/adapters/census`);
    expect(censusAdapterPaths.data).toBe(`${home}/ingest/census`);
    expect(censusAdapterPaths.staging).toBe(`${home}/ingest/census/staging`);
    expect(censusAdapterPaths.tiger).toBe(`${home}/ingest/census/staging/tiger`);
    expect(censusAdapterPaths.compileBuild).toBe(`${home}/shapes/compile`);
    expect(censusAdapterPaths.crosswalkBuild).toBe(`${home}/shapes/compile/us-geo-index`);
    expect(censusAdapterPaths.demographicsBuild).toBe(`${home}/shapes/compile/demographics-conus`);
    expect(censusAdapterPaths.deliverBuild).toBe(`${home}/shapes/publish`);
  });

  it('colocates fcc data and staging under ingest/fcc', () => {
    expect(fccAdapterPaths.data).toBe(`${home}/ingest/fcc`);
    expect(fccAdapterPaths.stagingFixed).toBe(`${home}/ingest/fcc/staging/fixed`);
  });

  it('colocates canada data and staging under ingest/canada', () => {
    expect(canadaAdapterPaths.data).toBe(`${home}/ingest/canada`);
    expect(canadaAdapterPaths.staging).toBe(`${home}/ingest/canada/staging`);
  });

  it('colocates enrichment data and staging under ingest/enrichment', () => {
    expect(enrichmentAdapterPaths.data).toBe(`${home}/ingest/enrichment`);
    expect(enrichmentAdapterPaths.staging).toBe(`${home}/ingest/enrichment/staging`);
  });

  it('colocates nielsen staging and deliver under ingest/nielsen', () => {
    expect(nielsenAdapterPaths.staging).toBe(`${home}/ingest/nielsen/staging`);
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${home}/ingest/nielsen/deliver/dist`);
  });

  it('colocates nielsen data under ingest/nielsen', () => {
    expect(nielsenAdapterPaths.data).toBe(`${home}/ingest/nielsen`);
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${home}/ingest/nielsen/deliver/dist`);
  });

  it('exposes registry lookup by adapter id', () => {
    expect(getAdapterPaths('nielsen')).toBe(nielsenAdapterPaths);
    expect(getAdapterPaths('census').data).toBe(censusAdapterPaths.data);
  });
});
