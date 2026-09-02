import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { writeCanadaNamespaceIndexes } from '../../../core/publish/globe-namespace.js';
import type { StatePlaceCatalog } from '../../../layers/city/export-census-places.js';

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
            url: '/country/ca/province/qc/city/montreal',
            geoid: '2466023',
            bbox: [-74, 45, -73, 46],
          },
          {
            slug: 'quebec',
            name: 'Quebec',
            url: '/country/ca/province/qc/city/quebec',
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
      fs.readFileSync(path.join(destRoot, 'country/ca/index.json'), 'utf8')
    ) as { children: { id: string; label: string }[] };
    expect(countryIndex.children.map((child) => child.id)).toEqual(['province', 'territory', 'city']);
    expect(countryIndex.children.find((child) => child.id === 'city')?.label).toBe('Cities');

    const provincesIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'country/ca/province/index.json'), 'utf8')
    ) as { count: number; states: { code: string }[] };
    expect(provincesIndex.count).toBe(2);
    expect(provincesIndex.states.map((state) => state.code)).toEqual(['on', 'qc']);

    const territoriesIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'country/ca/territory/index.json'), 'utf8')
    ) as { count: number; states: { code: string }[] };
    expect(territoriesIndex.count).toBe(0);

    const cityIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'country/ca/city/index.json'), 'utf8')
    ) as { states: { code: string; placeCount: number }[] };
    expect(cityIndex.states.map((state) => state.code)).toEqual(['on', 'qc']);
    expect(cityIndex.states.find((state) => state.code === 'on')?.placeCount).toBe(0);
    expect(cityIndex.states.find((state) => state.code === 'qc')?.placeCount).toBe(2);

    const qcDetail = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'country/ca/province/qc/index.json'), 'utf8')
    ) as { children?: unknown; entries: { slug: string }[]; label: string };
    expect(qcDetail.children).toBeUndefined();
    expect(qcDetail.label).toBe('Quebec cities');
    expect(qcDetail.entries.map((entry) => entry.slug)).toEqual(['montreal', 'quebec']);
  });
});
