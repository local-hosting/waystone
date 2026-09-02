import { describe, expect, it } from 'vitest';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import { canadaAdapterPaths } from '../../../adapters/canada/paths.js';
import { nielsenAdapterPaths } from '../../../adapters/nielsen/paths.js';
import { getAdapterPaths } from '../../../src/adapters/index.js';
import { GEO_PIPELINE_ROOT } from '../../../src/repo-paths.js';
import {
  resolveFieldwiseDataHome,
  resolveShapesRepoRoot,
  shapesPublishPath,
} from '../../../src/pipeline/workspace/data-home.js';

const repoRoot = resolveShapesRepoRoot();
const dataHome = resolveFieldwiseDataHome();

describe('adapter path APIs', () => {
  it('uses repo data/ for ingest and compile and repo data/publish/ for CDN publish', () => {
    expect(dataHome).toBe(`${repoRoot}/data`);
    expect(censusAdapterPaths.root).toBe(`${GEO_PIPELINE_ROOT}/adapters/census`);
    expect(censusAdapterPaths.data).toBe(`${dataHome}/ingest/census`);
    expect(censusAdapterPaths.staging).toBe(`${dataHome}/ingest/census/staging`);
    expect(censusAdapterPaths.tiger).toBe(`${dataHome}/ingest/census/staging/tiger`);
    expect(censusAdapterPaths.compileBuild).toBe(`${dataHome}/compile`);
    expect(censusAdapterPaths.usCrosswalkBuild).toBe(`${dataHome}/compile/us-crosswalk`);
    expect(censusAdapterPaths.demographicsBuild).toBe(`${dataHome}/compile/demographics-conus`);
    expect(censusAdapterPaths.deliverBuild).toBe(shapesPublishPath());
    expect(censusAdapterPaths.deliverBuild).toBe(`${repoRoot}/data/publish`);
  });

  it('colocates canada data and staging under data/ingest/canada', () => {
    expect(canadaAdapterPaths.data).toBe(`${dataHome}/ingest/canada`);
    expect(canadaAdapterPaths.staging).toBe(`${dataHome}/ingest/canada/staging`);
  });

  it('colocates nielsen staging and deliver under data/ingest/nielsen', () => {
    expect(nielsenAdapterPaths.staging).toBe(`${dataHome}/ingest/nielsen/staging`);
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${dataHome}/ingest/nielsen/deliver/dist`);
  });

  it('colocates nielsen data under data/ingest/nielsen', () => {
    expect(nielsenAdapterPaths.data).toBe(`${dataHome}/ingest/nielsen`);
    expect(nielsenAdapterPaths.deliverBuild).toBe(`${dataHome}/ingest/nielsen/deliver/dist`);
  });

  it('exposes registry lookup by adapter id', () => {
    expect(getAdapterPaths('nielsen')).toBe(nielsenAdapterPaths);
    expect(getAdapterPaths('census').data).toBe(censusAdapterPaths.data);
  });
});
