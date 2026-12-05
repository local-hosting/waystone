import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { censusAdapterPaths } from '../../../adapters/census/paths.js';
import {
  buildCountyGeometryCache,
  buildDmaShapesFromCounties,
  countInteriorRings,
  roundCountyGeometry,
} from '../../../src/crosswalk/dma-shapes.js';
import type { CountyFeature } from '../../../src/types/county-feature.js';


function hasDmaEnrichedCounties(): boolean {
  if (!fs.existsSync(censusAdapterPaths.countiesAll)) return false;
  const counties = JSON.parse(
    fs.readFileSync(censusAdapterPaths.countiesAll, 'utf8')
  ) as { features?: CountyFeature[] };
  return counties.features?.some((feature) => Boolean(feature.properties?.dmaSlug)) ?? false;
}

const outerRing = [
  [-106.0, 39.5],
  [-104.5, 39.5],
  [-104.5, 41.0],
  [-106.0, 41.0],
  [-106.0, 39.5],
];

/** Denver/Broomfield-style vertical sliver (~590:1 aspect). */
const sliverHole = [
  [-105.055, 40.0],
  [-105.0549, 40.0],
  [-105.0549, 40.07],
  [-105.055, 40.07],
  [-105.055, 40.0],
];

function county(
  fips: string,
  dmaSlug: string,
  dmaName: string,
  geometry: CountyFeature['geometry']
): CountyFeature {
  return {
    type: 'Feature',
    geometry,
    properties: { fips, countyName: fips, dmaSlug, dmaName },
  };
}

describe('buildDmaShapesFromCounties', () => {
  it('adjacent DMAs share identical vertices on county borders', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-shapes-shared-edge-'));
    const destDir = path.join(tmp, 'nielsen');

    const sharedLon = -85;
    const westCounty = [
      [sharedLon, 35],
      [-86, 35],
      [-86, 36],
      [sharedLon, 36],
      [sharedLon, 35],
    ];
    const eastCounty = [
      [-84, 35],
      [sharedLon, 35],
      [sharedLon, 36],
      [-84, 36],
      [-84, 35],
    ];

    buildDmaShapesFromCounties(
      [
        county('47001', 'knoxville', 'Knoxville, TN', {
          type: 'Polygon',
          coordinates: [westCounty],
        }),
        county('47002', 'chattanooga', 'Chattanooga, TN', {
          type: 'Polygon',
          coordinates: [eastCounty],
        }),
      ],
      destDir
    );

    const knoxville = JSON.parse(
      fs.readFileSync(path.join(destDir, 'knoxville.json'), 'utf8')
    ) as { geometry: CountyFeature['geometry'] };
    const chattanooga = JSON.parse(
      fs.readFileSync(path.join(destDir, 'chattanooga.json'), 'utf8')
    ) as { geometry: CountyFeature['geometry'] };

    const collectVertices = (geometry: CountyFeature['geometry']): [number, number][] => {
      const points: [number, number][] = [];
      const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
      for (const poly of polys) {
        for (const ring of poly) {
          for (const [lon, lat] of ring) points.push([lon, lat]);
        }
      }
      return points;
    };

    const onSharedEdge = (points: [number, number][], lon: number) =>
      [...new Set(
        points
          .filter(([x]) => Math.abs(x - lon) < 1e-5)
          .map(([, lat]) => Number(lat.toFixed(5)))
      )].sort((a, b) => a - b);

    expect(onSharedEdge(collectVertices(knoxville.geometry), sharedLon)).toEqual(
      onSharedEdge(collectVertices(chattanooga.geometry), sharedLon)
    );
  });

  it('buildCountyGeometryCache prepares each fips once', () => {
    const geometry = {
      type: 'Polygon' as const,
      coordinates: [outerRing],
    };
    const cache = buildCountyGeometryCache([
      county('08001', 'denver', 'Denver, CO', geometry),
      county('08001', 'denver', 'Denver, CO', geometry),
    ]);
    expect(cache.size).toBe(1);
    expect(cache.get('08001')).toEqual(roundCountyGeometry(geometry));
  });

  it('strips degenerate interior rings after optimize', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-shapes-'));
    const destDir = path.join(tmp, 'nielsen');

    const count = buildDmaShapesFromCounties(
      [
        county('08001', 'denver', 'Denver, CO', {
          type: 'Polygon',
          coordinates: [outerRing, sliverHole],
        }),
      ],
      destDir
    );

    expect(count).toBe(1);

    const written = JSON.parse(fs.readFileSync(path.join(destDir, 'denver.json'), 'utf8')) as {
      geometry: { type: string; coordinates: unknown[][] };
    };

    expect(written.geometry.coordinates.length).toBe(1);
  });

  it('keeps interior rings that enclose a county assigned to another DMA', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-shapes-enclave-'));
    const destDir = path.join(tmp, 'nielsen');

    const hostOuter = [
      [-78.8, 38.2],
      [-78.2, 38.2],
      [-78.2, 38.8],
      [-78.8, 38.8],
      [-78.8, 38.2],
    ];
    const enclaveHole = [
      [-78.55, 38.45],
      [-78.45, 38.45],
      [-78.45, 38.55],
      [-78.55, 38.55],
      [-78.55, 38.45],
    ];
    const enclosedCounty = [
      [-78.52, 38.48],
      [-78.48, 38.48],
      [-78.48, 38.52],
      [-78.52, 38.52],
      [-78.52, 38.48],
    ];

    buildDmaShapesFromCounties(
      [
        county('51001', 'harrisonburg', 'Harrisonburg, VA', {
          type: 'Polygon',
          coordinates: [hostOuter, enclaveHole],
        }),
        county('51002', 'richmond-petersburg', 'Richmond, VA', {
          type: 'Polygon',
          coordinates: [enclosedCounty],
        }),
      ],
      destDir
    );

    const host = JSON.parse(
      fs.readFileSync(path.join(destDir, 'harrisonburg.json'), 'utf8')
    ) as { geometry: CountyFeature['geometry'] };

    expect(countInteriorRings(host.geometry)).toBe(1);
  });

  it('strips spurious union holes that do not enclose another DMA county', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-shapes-spurious-'));
    const destDir = path.join(tmp, 'nielsen');

    const countyA = [
      [-105.2, 39.5],
      [-104.8, 39.5],
      [-104.8, 40.0],
      [-105.2, 40.0],
      [-105.2, 39.5],
    ];
    const countyB = [
      [-104.8, 39.5],
      [-104.4, 39.5],
      [-104.4, 40.0],
      [-104.8, 40.0],
      [-104.8, 39.5],
    ];

    buildDmaShapesFromCounties(
      [
        county('08001', 'denver', 'Denver, CO', { type: 'Polygon', coordinates: [countyA] }),
        county('08002', 'denver', 'Denver, CO', { type: 'Polygon', coordinates: [countyB] }),
      ],
      destDir
    );

    const denver = JSON.parse(fs.readFileSync(path.join(destDir, 'denver.json'), 'utf8')) as {
      geometry: CountyFeature['geometry'];
    };

    expect(countInteriorRings(denver.geometry)).toBe(0);
  });

  it.skipIf(!hasDmaEnrichedCounties())(
    'rebuilt CONUS DMAs have no spurious interior rings',
    () => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dma-shapes-conus-'));
      const destDir = path.join(tmp, 'nielsen');
      const counties = JSON.parse(
        fs.readFileSync(censusAdapterPaths.countiesAll, 'utf8')
      ) as { features: CountyFeature[] };

      buildDmaShapesFromCounties(counties.features, destDir);

      let totalHoles = 0;
      let dmasWithHoles = 0;
      for (const file of fs.readdirSync(destDir).filter((name) => name.endsWith('.json'))) {
        const slug = file.replace('.json', '');
        const parsed = JSON.parse(fs.readFileSync(path.join(destDir, slug + '.json'), 'utf8')) as {
          geometry: CountyFeature['geometry'];
        };
        const holes = countInteriorRings(parsed.geometry);
        totalHoles += holes;
        if (holes > 0) dmasWithHoles++;
      }

      expect(countInteriorRings(
        JSON.parse(fs.readFileSync(path.join(destDir, 'denver.json'), 'utf8')).geometry
      )).toBe(0);
      expect(totalHoles).toBe(2);
      expect(dmasWithHoles).toBe(1);
    },
    30_000
  );
});
