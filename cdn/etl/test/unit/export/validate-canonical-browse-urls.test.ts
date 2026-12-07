import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { writeCanadaNamespaceIndexes } from '../../../core/publish/globe-namespace.js';
import type { StatePlaceCatalog } from '../../../layers/city/export-census-places.js';
import {
  assertCanonicalBrowseUrlsInDist,
  canonicalizeBrowseUrlsInDist,
  collectCanonicalBrowseUrlViolations,
  findCanonicalBrowseUrlViolation,
} from '../../../core/deploy/validate-canonical-browse-urls.js';

describe('validate-canonical-browse-urls', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('flags legacy country browse URLs', () => {
    expect(findCanonicalBrowseUrlViolation('/us')).toBe('/country/us');
    expect(findCanonicalBrowseUrlViolation('/country/us')).toBeNull();
  });

  it('flags legacy place shard URLs in catalog entries', () => {
    const violations = collectCanonicalBrowseUrlViolations(
      {
        children: [{ id: 'us', label: 'United States', url: '/us', index: '/us' }],
        entries: [{ slug: 'montreal', url: '/ca/place/qc/montreal' }],
      },
      { file: '/index.json', jsonPath: '' }
    );
    expect(violations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          jsonPath: 'children[0].url',
          value: '/us',
          expected: '/country/us',
        }),
        expect.objectContaining({
          jsonPath: 'entries[0].url',
          value: '/ca/place/qc/montreal',
          expected: '/country/ca/province/qc/city/montreal',
        }),
      ])
    );
  });

  it('skips geometry and storage catalog index paths', () => {
    const violations = collectCanonicalBrowseUrlViolations(
      {
        geometry: '/us/state/ar.json',
        index: '/us/state/ar/city/index.json',
        states: [{ code: 'ar', geometry: '/us/state/ar/cities' }],
      },
      { file: '/us/state/ar/index.json', jsonPath: '' }
    );
    expect(violations).toHaveLength(0);
  });

  it('passes for exported canada namespace indexes', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-ca-canonical-'));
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
    ];

    const provinceCatalogs: StatePlaceCatalog[] = [
      {
        state: 'qc',
        featureCount: 1,
        entries: [
          {
            slug: 'montreal',
            name: 'Montreal',
            url: '/country/ca/province/qc/city/montreal',
            geoid: '2466023',
            bbox: [-74, 45, -73, 46],
          },
        ],
      },
    ];

    writeCanadaNamespaceIndexes({
      destRoot,
      provinceCatalogs,
      provinceFeatures,
    });

    expect(() => assertCanonicalBrowseUrlsInDist(destRoot)).not.toThrow();
  });
  it('migrates legacy H3 crosswalk browse URLs in tier catalogs', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-h3-canonical-migrate-'));
    tmpDirs.push(root);
    const destRoot = path.join(root, 'dest');
    fs.mkdirSync(path.join(destRoot, 'h3', 'r0'), { recursive: true });
    fs.writeFileSync(
      path.join(destRoot, 'h3', 'r0', 'index.json'),
      JSON.stringify({
        version: 1,
        resolution: 0,
        cellCount: 1,
        cells: [{ id: '800d', url: '/h3/800d', zipCount: 3 }],
      })
    );

    const result = canonicalizeBrowseUrlsInDist(destRoot);
    expect(result).toEqual({ files: 1, changes: 1 });
    const tierIndex = JSON.parse(
      fs.readFileSync(path.join(destRoot, 'h3', 'r0', 'index.json'), 'utf8')
    ) as { cells: { url: string }[] };
    expect(tierIndex.cells[0]?.url).toBe('/h3/r0/800d');
    expect(() => assertCanonicalBrowseUrlsInDist(destRoot)).not.toThrow();
  });

  it('does not null browse URLs that are already canonical', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-canonical-keep-'));
    tmpDirs.push(root);
    const destRoot = path.join(root, 'dest');
    fs.mkdirSync(destRoot, { recursive: true });
    fs.writeFileSync(
      path.join(destRoot, 'index.json'),
      JSON.stringify({
        children: [{ id: 'country', label: 'By Country', url: '/country', index: '/country' }],
      })
    );

    const result = canonicalizeBrowseUrlsInDist(destRoot);
    expect(result).toEqual({ files: 0, changes: 0 });
    const manifest = JSON.parse(fs.readFileSync(path.join(destRoot, 'index.json'), 'utf8')) as {
      children: { url: string; index: string }[];
    };
    expect(manifest.children[0]?.url).toBe('/country');
    expect(manifest.children[0]?.index).toBe('/country');
  });

  it('migrates legacy browse URLs in dist catalogs', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'globe-canonical-migrate-'));
    tmpDirs.push(root);
    const destRoot = path.join(root, 'dest');
    fs.mkdirSync(destRoot, { recursive: true });
    fs.writeFileSync(
      path.join(destRoot, 'index.json'),
      JSON.stringify({
        children: [{ id: 'us', label: 'United States', url: '/us', index: '/us' }],
      })
    );

    const result = canonicalizeBrowseUrlsInDist(destRoot);
    expect(result).toEqual({ files: 1, changes: 2 });
    const manifest = JSON.parse(fs.readFileSync(path.join(destRoot, 'index.json'), 'utf8')) as {
      children: { url: string; index: string }[];
    };
    expect(manifest.children[0]?.url).toBe('/country/us');
    expect(() => assertCanonicalBrowseUrlsInDist(destRoot)).not.toThrow();
  });
});
