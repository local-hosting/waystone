import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { writeCanadaNamespaceIndexes } from '../../../src/export/globe-namespace.js';
import type { StatePlaceCatalog } from '../../../src/export/export-census-places.js';

describe('writeCanadaNamespaceIndexes', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('lists all provinces in /ca/province and /ca/city even when only one has places', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-ca-ns-'));
    tmpDirs.push(root);
    const destRoot = path.join(root, 'dest');

    const provinceFeatures = [
      {
        type: 'Feature' as const,
        properties: { pruid: '24', stateCode: 'qc', name: 'Quebec' },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [[[-74, 45], [-73, 45], [-73, 46], [-74, 46], [-74, 45]]],
        },
      },
      {
        type: 'Feature' as const,
        properties: { pruid: '35', stateCode: 'on', name: 'Ontario' },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [[[-80, 43], [-79, 43], [-79, 44], [-80, 44], [-80, 43]]],
        },
      },
    ];

    const provinceCatalogs: StatePlaceCatalog[] = [
      {
        state: 'qc',
        featureCount: 2,
        entries: [
          {
            slug: 'montreal',
            name: 'Montreal',
            url: '/ca/place/qc/montreal',
            geoid: '2466023',
            bbox: [-74, 45, -73, 46],
          },
          {
            slug: 'quebec',
            name: 'Quebec',
            url: '/ca/place/qc/quebec',
            geoid: '2423027',
            bbox: [-72, 46, -71, 47],
          },
        ],
      },
    ];

    writeCanadaNamespaceIndexes({
      destRoot,
      provinceCatalogs,
      provinceFeatures,
    });

    const countryIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'ca/index.json'), 'utf8')
    ) as { children: { id: string }[] };
    expect(countryIndex.children.map((child) => child.id)).toEqual(['province', 'territory', 'city']);

    const provincesIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'ca/province/index.json'), 'utf8')
    ) as { count: number; states: { code: string }[] };
    expect(provincesIndex.count).toBe(2);
    expect(provincesIndex.states.map((state) => state.code)).toEqual(['on', 'qc']);

    const territoriesIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'ca/territory/index.json'), 'utf8')
    ) as { count: number; states: { code: string }[] };
    expect(territoriesIndex.count).toBe(0);

    const cityIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'ca/city/index.json'), 'utf8')
    ) as { states: { code: string; placeCount: number }[] };
    expect(cityIndex.states.map((state) => state.code)).toEqual(['on', 'qc']);
    expect(cityIndex.states.find((state) => state.code === 'on')?.placeCount).toBe(0);
    expect(cityIndex.states.find((state) => state.code === 'qc')?.placeCount).toBe(2);

    const qcDetail = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'ca/province/qc/index.json'), 'utf8')
    ) as { children: { id: string; url: string }[] };
    expect(qcDetail.children.map((child) => child.id)).toEqual(['city']);
    expect(qcDetail.children[0]?.url).toBe('/ca/province/qc/city');
  });
});
