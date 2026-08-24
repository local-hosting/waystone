import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { latLngToCell } from 'h3-js';
import { describe, expect, it } from 'vitest';
import { exportVenueGeopoints } from '../../../src/export/export-venue-geopoints.js';
import {
  canonicalVenueH3CellId,
  globeVenueH3CellUrl,
  globeVenueTypeCellsUrl,
} from '../../../../host/paths-node.js';

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data)}\n`, 'utf8');
}

describe('export venue geopoints', () => {
  it('writes anonymous H3 cell sets only (no brand URLs)', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'venue-cdn-'));
    const sourceDir = path.join(tmp, 'source');
    const destRoot = path.join(tmp, 'out');
    const h3 = latLngToCell(38.25, -85.75, 1);

    writeJson(path.join(sourceDir, 'retail', 'index.json'), {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-85.75, 38.25] },
          properties: {
            slug: 'store-1',
            brand: 'retail',
            name: 'Retail - Louisville',
            geotype: 'electronics_store',
          },
        },
      ],
    });

    const result = exportVenueGeopoints({ sourceDir, destRoot });
    expect(result.brands).toEqual([
      { slug: 'retail', featureCount: 1, geotypes: ['electronics_store'] },
    ]);
    expect(result.assets).toHaveLength(1);
    expect(result.assets[0]?.url).toBe(globeVenueTypeCellsUrl('electronics_store'));

    expect(
      fs.existsSync(path.join(destRoot, 'country', 'us', 'venues', 'retail', 'index.json'))
    ).toBe(false);

    const cellsFile = path.join(
      destRoot,
      'country',
      'us',
      'venues',
      'types',
      'electronics_store',
      'cells.json'
    );
    expect(fs.existsSync(cellsFile)).toBe(true);
    const cells = JSON.parse(fs.readFileSync(cellsFile, 'utf8')) as {
      version: number;
      type: string;
      resolution: number;
      cells: string[];
    };
    expect(cells.version).toBe(1);
    expect(cells.type).toBe('electronics_store');
    expect(cells.resolution).toBe(1);
    expect(cells.cells).toEqual([h3]);

    const typeBrowse = path.join(
      destRoot,
      'country',
      'us',
      'venues',
      'types',
      'electronics_store',
      'index.json'
    );
    expect(fs.existsSync(typeBrowse)).toBe(true);
    const browse = JSON.parse(fs.readFileSync(typeBrowse, 'utf8')) as {
      entries: Array<{ slug: string; url: string }>;
    };
    expect(browse.entries).toHaveLength(1);
    expect(browse.entries[0]?.slug).toBe(h3);
    expect(browse.entries[0]?.url).toBe(globeVenueH3CellUrl(h3));

    const atomRel = globeVenueH3CellUrl(h3).slice(1).replace(/\.json$/, '');
    const atomPath = path.join(destRoot, atomRel);
    expect(fs.existsSync(atomPath)).toBe(true);
    const atom = JSON.parse(fs.readFileSync(atomPath, 'utf8')) as {
      type: string;
      features: Array<{
        geometry: { coordinates: [number, number] };
        properties: { h3: string; type: string };
      }>;
    };
    expect(atom.type).toBe('FeatureCollection');
    expect(atom.features).toHaveLength(1);
    expect(atom.features[0]?.properties).toEqual({
      h3: canonicalVenueH3CellId(h3),
      type: 'electronics_store',
    });
    expect(atom.features[0]?.geometry.coordinates).toHaveLength(2);

    const catalog = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'country', 'us', 'venues', 'index.json'), 'utf8')
    ) as { version: number; count: number; entries: unknown[] };
    expect(catalog.version).toBe(4);
    expect(catalog.count).toBe(1);
    expect(catalog.entries).toHaveLength(1);
  });

  it('dedupes anonymous cells by h3 across brands in a type slice', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'venue-cdn-geo-'));
    const sourceDir = path.join(tmp, 'source');
    const destRoot = path.join(tmp, 'out');

    writeJson(path.join(sourceDir, 'ikea', 'index.json'), {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-73.9, 40.7] },
          properties: { slug: 'ikea-1', brand: 'ikea', name: 'IKEA', geotype: 'furniture_store' },
        },
      ],
    });
    writeJson(path.join(sourceDir, 'retail', 'index.json'), {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-85.75, 38.25] },
          properties: { slug: 'store-1', brand: 'retail', name: 'Retail', geotype: 'electronics_store' },
        },
      ],
    });

    const result = exportVenueGeopoints({ sourceDir, destRoot });
    expect(result.geotypes.map((g) => g.slug).sort()).toEqual([
      'electronics_store',
      'furniture_store',
    ]);

    const electronics = JSON.parse(
      fs.readFileSync(
        path.join(destRoot, 'country', 'us', 'venues', 'types', 'electronics_store', 'cells.json'),
        'utf8'
      )
    ) as { cells: unknown[] };
    expect(electronics.cells).toHaveLength(1);
  });
});
