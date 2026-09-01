import { describe, expect, it } from 'vitest';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { canadaAdapterPaths } from '../../../adapters/canada/paths.js';
import { nielsenAdapterPaths } from '../../../adapters/nielsen/paths.js';
import { getAdapterPaths } from '../../../src/adapters/index.js';
import { GEO_PIPELINE_ROOT } from '../../../src/repo-paths.js';
import { resolveShapesWorkspaceRoot } from '../../../src/pipeline/workspace/data-home.js';

const workspace = resolveShapesWorkspaceRoot();

describe('adapter path APIs', () => {
  it('uses repo dist/ workspace for ingest, shapes compile, and CDN publish', () => {
    expect(censusAdapterPaths.root).toBe(`${GEO_PIPELINE_ROOT}/adapters/census`);
    expect(censusAdapterPaths.data).toBe(`${workspace}/ingest/census`);
    expect(censusAdapterPaths.staging).toBe(`${workspace}/ingest/census/staging`);
    expect(censusAdapterPaths.tiger).toBe(`${workspace}/ingest/census/staging/tiger`);
    expect(censusAdapterPaths.compileBuild).toBe(`${workspace}/compile`);
    expect(censusAdapterPaths.crosswalkBuild).toBe(`${workspace}/compile/us-geo-index`);
    expect(censusAdapterPaths.demographicsBuild).toBe(`${workspace}/compile/demographics-conus`);
    expect(censusAdapterPaths.deliverBuild).toBe(`${workspace}/publish`);
  });

  it('colocates canada data and staging under dist/ingest/canada', () => {
    expect(canadaAdapterPaths.data).toBe(`${workspace}/ingest/canada`);
    expect(canadaAdapterPaths.staging).toBe(`${workspace}/ingest/canada/staging`);
  });

  it('colocates nielsen staging and deliver under dist/ingest/nielsen', () => {
    expect(nielsenAdapterPaths.staging).toBe(`${workspace}/ingest/nielsen/staging`);
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${workspace}/ingest/nielsen/deliver/dist`);
  });

  it('colocates nielsen data under dist/ingest/nielsen', () => {
    expect(nielsenAdapterPaths.data).toBe(`${workspace}/ingest/nielsen`);
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${workspace}/ingest/nielsen/deliver/dist`);
  });

  it('exposes registry lookup by adapter id', () => {
    expect(getAdapterPaths('nielsen')).toBe(nielsenAdapterPaths);
    expect(getAdapterPaths('census').data).toBe(censusAdapterPaths.data);
  });
});
