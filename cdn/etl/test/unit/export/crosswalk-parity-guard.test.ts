import * as fs from 'fs';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  crosswalkParityGuardFailed,
  runCrosswalkParityGuard,
} from '../../../core/crosswalk/crosswalk-parity-guard.js';
import { shapesCompilePath } from '../../../src/pipeline/workspace/data-home.js';

function flattenCountyToDma(data: Record<string, { dmaSlug?: string } | string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [fips, row] of Object.entries(data)) {
    if (typeof row === 'string') out[fips] = row;
    else if (row?.dmaSlug) out[fips] = row.dmaSlug;
  }
  return out;
}

const US_FIXTURE_ROOT =
  process.env.US_CROSSWALK_BUILD?.trim() || shapesCompilePath('us-crosswalk');
const GEO_FIXTURE_ROOT =
  process.env.H3_INDEX_BUILD?.trim() || shapesCompilePath('h3-index');

function fixtureExists(): boolean {
  const crosswalksDir = path.join(US_FIXTURE_ROOT, 'crosswalks');
  return (
    fs.existsSync(path.join(GEO_FIXTURE_ROOT, 'crosswalks/h3-r5-to-zips.json')) &&
    fs.existsSync(path.join(crosswalksDir, 'h3-to-dma.json')) &&
    fs.existsSync(path.join(crosswalksDir, 'county-to-dma.json')) &&
    fs.existsSync(path.join(crosswalksDir, 'dma-to-counties.json'))
  );
}

describe('crosswalkParityGuard', () => {
  const tmpRoots: string[] = [];

  afterEach(() => {
    for (const root of tmpRoots) {
      fs.rmSync(root, { recursive: true, force: true });
    }
    tmpRoots.length = 0;
  });

  it('flags missing h3-to-dma for h3-r5 cells', () => {
    const report = runCrosswalkParityGuard({
      tables: {
        h3R5ToZips: { '854cc50bfffffff': ['01009'] },
        h3ToDma: {},
        countyToDma: {},
        dmaToCounties: {},
      },
      maxSamples: 5,
    });
    expect(report.h3MissingDma).toBe(1);
    expect(crosswalkParityGuardFailed(report)).toBe(true);
  });

  it.skipIf(!fixtureExists())('reports parity against local crosswalk build', { timeout: 120000 }, () => {
    const crosswalksDir = path.join(US_FIXTURE_ROOT, 'crosswalks');
    const report = runCrosswalkParityGuard({
      tables: {
        h3R5ToZips: JSON.parse(
          fs.readFileSync(path.join(GEO_FIXTURE_ROOT, 'crosswalks/h3-r5-to-zips.json'), 'utf8')
        ),
        h3ToDma: JSON.parse(fs.readFileSync(path.join(crosswalksDir, 'h3-to-dma.json'), 'utf8')),
        countyToDma: flattenCountyToDma(JSON.parse(
          fs.readFileSync(path.join(crosswalksDir, 'county-to-dma.json'), 'utf8')
        )),
        dmaToCounties: JSON.parse(
          fs.readFileSync(path.join(crosswalksDir, 'dma-to-counties.json'), 'utf8')
        ),
      },
      countiesPath: path.join(US_FIXTURE_ROOT, 'shapes/counties/all.json'),
      maxSamples: 20,
    });

    // Log for manual inspection when running locally
    if (crosswalkParityGuardFailed(report)) {
      console.log(JSON.stringify(report, null, 2));
    }

    expect(report.h3MissingDma).toBe(0);
    expect(report.h3CentroidMismatch).toBe(0);
    expect(report.countyTableMismatch).toBe(0);
    expect(report.countyInverseMismatch).toBe(0);
  });
});
