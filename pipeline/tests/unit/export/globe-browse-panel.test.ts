import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  browseHrefWithMapCamera,
  browseSelectionMatches,
  collectBrowseLinks,
  isClientNavPath,
  parentBrowsePath,
  resolveBrowseColumnStack,
  resolveBrowseOutlineGeometryPath,
  resolveDefaultBrowseTrail,
  updateBrowseTrailOnSelect,
} from '../../../src/export/view/globe-browse-panel.js';
import { setZipStateLookup } from '../../../src/census/zip-state-lookup.js';

describe('globe-browse-panel cell crosswalk', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists resolution tiers from /cell/index.json', () => {
    const links = collectBrowseLinks(
      {
        version: 2,
        tiers: [
          {
            resolution: 2,
            cellCount: 165,
            index: '/cell/r2/index.json',
          },
          {
            resolution: 5,
            cellCount: 16945,
            index: '/cell/r5/index.json',
          },
        ],
      },
      '/cell'
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      href: '/cell/r2',
      label: 'r2',
      path: '/cell/r2/index.json',
      count: 165,
    });
    expect(links[1]).toMatchObject({
      href: '/cell/r5',
      label: 'r5',
      count: 16945,
    });
  });

  it('lists cell shards from tier index.json', () => {
    const links = collectBrowseLinks(
      {
        version: 1,
        resolution: 2,
        cellCount: 2,
        cells: [
          { id: '820c0', url: '/cell/r2/820c0', zipCount: 7 },
          { id: '820c07', url: '/cell/r2/820c07', zipCount: 8 },
        ],
      },
      '/cell/r2'
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      href: '/cell/r2/820c0',
      label: '820c0',
      count: 7,
    });
    expect(links[1]).toMatchObject({
      href: '/cell/r2/820c07',
      label: '820c07',
      count: 8,
    });
  });


  it('maps canada city state catalog index shards to browse hrefs', () => {
    const links = collectBrowseLinks(
      {
        version: 1,
        label: 'Census subdivisions by province',
        states: [
          {
            code: 'qc',
            name: 'Quebec',
            url: '/ca/province/qc',
            index: '/ca/province/qc/city/index.json',
            geometry: '/ca/province/qc/cities',
            placeCount: 1282,
          },
        ],
      },
      '/ca/city'
    );

    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({
      href: '/ca/province/qc/city',
      label: 'QUEBEC',
      path: '/ca/province/qc/city/index.json',
      count: 1282,
    });
  });

  it('maps city state catalog index shards to browse hrefs', () => {
    const links = collectBrowseLinks(
      {
        version: 1,
        label: 'Cities',
        states: [
          {
            code: 'ct',
            name: 'Connecticut',
            url: '/us/state/ct',
            index: '/us/state/ct/city/index.json',
            geometry: '/us/state/ct/cities',
            placeCount: 12,
          },
        ],
      },
      '/us/city'
    );

    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({
      href: '/us/state/ct/city',
      label: 'CONNECTICUT',
      path: '/us/state/ct/city/index.json',
      count: 12,
    });
  });

  it('maps county and zip state catalog rows to per-state child catalogs', () => {
    const countyLinks = collectBrowseLinks(
      {
        version: 1,
        title: 'Counties',
        states: [{ code: 'ct', name: 'Connecticut', url: '/us/state/ct', countyCount: 9 }],
      },
      '/us/county'
    );
    expect(countyLinks[0]).toMatchObject({ href: '/us/state/ct/county', count: 9 });

    const zipLinks = collectBrowseLinks(
      {
        version: 1,
        label: 'ZIP codes',
        states: [{ code: 'ct', name: 'Connecticut', url: '/us/state/ct', zipCount: 280 }],
      },
      '/us/zip'
    );
    expect(zipLinks[0]).toMatchObject({ href: '/us/state/ct/zip', count: 280 });
  });

  it('highlights state layer catalog rows for child county and zip shapes', () => {
    expect(browseSelectionMatches('/us/state/ct/county', '/us/county/09110')).toBe(true);
    setZipStateLookup({ '06001': 'ct' });
    expect(browseSelectionMatches('/us/state/ct/zip', '/us/zip/06001')).toBe(true);
  });

  it('highlights state rows when active trail is a child catalog or shape', () => {
    expect(browseSelectionMatches('/us/state/ma', '/us/state/ma/city')).toBe(true);
    expect(browseSelectionMatches('/us/state/ma', '/us/city/ma/boston')).toBe(true);
    expect(browseSelectionMatches('/ca/province/qc', '/ca/province/qc/cities-index')).toBe(true);
    expect(browseSelectionMatches('/ca/province/qc', '/ca/place/qc/aguanish')).toBe(true);
    expect(browseSelectionMatches('/ca/province/qc/city', '/ca/province/qc/cities-index')).toBe(true);
    expect(browseSelectionMatches('/us/state/ct', '/us/state/ma/city')).toBe(false);
  });

  it('truncates browse trail when selecting a parent column row', () => {
    const trail = ['/', '/us', '/us/state', '/us/state/ma', '/us/state/ma/city'];
    expect(updateBrowseTrailOnSelect(trail, 2, '/us/state/ma')).toEqual([
      '/',
      '/us',
      '/us/state',
      '/us/state/ma',
    ]);
  });

  it('resolves parent browse paths for cell tiers and shards', () => {
    expect(parentBrowsePath('/cell/r2')).toBe('/cell');
    expect(parentBrowsePath('/cell/r2/820c0')).toBe('/cell/r2');
    expect(parentBrowsePath('/cell')).toBeNull();
    expect(parentBrowsePath('/us/county/02013')).toBe('/us/state/ak/county');
    expect(parentBrowsePath('/us/state/ma/city')).toBe('/us/city');
    expect(parentBrowsePath('/us/city/ma/boston')).toBe('/us/state/ma/city');
    expect(parentBrowsePath('/us/state/ma/county')).toBe('/us/county');
    expect(parentBrowsePath('/us/state/ma/zip')).toBe('/us/zip');
    expect(parentBrowsePath('/us/state/me/23009')).toBe('/us/state/me/county');
  });

  it('appends map camera hash to browse hrefs when present', () => {
    vi.stubGlobal('window', {
      location: { hash: '#map=8/38.5/-98.2/45/-12' },
    });
    expect(browseHrefWithMapCamera('/us/county/02013')).toBe(
      '/us/county/02013#map=8/38.5/-98.2/45/-12'
    );

    vi.stubGlobal('window', { location: { hash: '' } });
    expect(browseHrefWithMapCamera('/us/county/02013')).toBe('/us/county/02013');
  });

  it('does not list manifest providers as root countries', () => {
    const links = collectBrowseLinks(
      {
        children: [{ id: 'us', label: 'United States', url: '/us', index: '/us' }],
        providers: [{ id: 'dma', label: 'DMA', indexUrl: '/markets/dma' }],
      },
      '/'
    );

    expect(links.map((link) => link.label)).toEqual(['United States']);
  });

  it('strips .json from catalog entry urls for browse hrefs', () => {
    const links = collectBrowseLinks(
      {
        version: 1,
        label: 'DMA markets',
        entries: [{ slug: 'austin', url: '/markets/dma/austin.json' }],
      },
      '/markets/dma'
    );

    expect(links[0]).toMatchObject({
      href: '/markets/dma/austin',
      path: '/markets/dma/austin.json',
    });
  });

  it('routes DMA browse under United States', () => {
    expect(resolveDefaultBrowseTrail('/markets/dma')).toEqual(['/', '/us', '/markets/dma']);
    expect(resolveDefaultBrowseTrail('/markets/dma/austin')).toEqual([
      '/',
      '/us',
      '/markets/dma',
    ]);
    expect(resolveBrowseColumnStack('/markets/dma')).toEqual([
      { catalogPath: '/', activeHref: '/us' },
      { catalogPath: '/us', activeHref: '/markets/dma' },
      { catalogPath: '/markets/dma', activeHref: null },
    ]);
  });

  it('classifies client-nav paths for in-app routing', () => {
    expect(isClientNavPath('/')).toBe(true);
    expect(isClientNavPath('/us/county')).toBe(true);
    expect(isClientNavPath('/us/county/02013')).toBe(true);
    expect(isClientNavPath('/us/state/ak')).toBe(true);
    expect(isClientNavPath('/us/county/index.json')).toBe(false);
    expect(isClientNavPath('/_view/shape.js')).toBe(false);
  });

  it('drops stale country prefixes from cell shard browse trails', () => {
    expect(
      resolveBrowseColumnStack('/cell/r1/810c', ['/', '/us', '/cell', '/cell/r1'])
    ).toEqual([
      { catalogPath: '/', activeHref: '/cell' },
      { catalogPath: '/cell', activeHref: '/cell/r1' },
      { catalogPath: '/cell/r1', activeHref: '/cell/r1/810c' },
    ]);
  });

  it('keeps cell tier in browse trail when selecting r2 from /cell', () => {
    expect(updateBrowseTrailOnSelect(['/', '/cell'], 1, '/cell/r2')).toEqual([
      '/',
      '/cell',
      '/cell/r2',
    ]);
    expect(resolveBrowseColumnStack('/cell/r2')).toEqual([
      { catalogPath: '/', activeHref: '/cell' },
      { catalogPath: '/cell', activeHref: '/cell/r2' },
      { catalogPath: '/cell/r2', activeHref: null },
    ]);
    expect(resolveBrowseColumnStack('/cell/r2', ['/', '/cell'])).toEqual([
      { catalogPath: '/', activeHref: '/cell' },
      { catalogPath: '/cell', activeHref: '/cell/r2' },
      { catalogPath: '/cell/r2', activeHref: null },
    ]);
  });

  it('builds finder-style column stacks from browse trails', () => {
    expect(resolveDefaultBrowseTrail('/us')).toEqual(['/', '/us']);
    expect(resolveDefaultBrowseTrail('/us/state/ar/county')).toEqual([
      '/',
      '/us',
      '/us/county',
      '/us/state/ar/county',
    ]);
    expect(resolveBrowseColumnStack('/us/state/ar/county')).toEqual([
      { catalogPath: '/', activeHref: '/us' },
      { catalogPath: '/us', activeHref: '/us/county' },
      { catalogPath: '/us/county', activeHref: '/us/state/ar/county' },
      { catalogPath: '/us/state/ar/county', activeHref: null },
    ]);
    expect(resolveBrowseColumnStack('/us/county/01001')).toEqual([
      { catalogPath: '/', activeHref: '/us' },
      { catalogPath: '/us', activeHref: '/us/county' },
      { catalogPath: '/us/county', activeHref: '/us/state/al/county' },
      { catalogPath: '/us/state/al/county', activeHref: '/us/county/01001' },
    ]);
  });
});

describe('resolveBrowseOutlineGeometryPath', () => {
  it('prefers explicit geometry on catalog JSON', () => {
    expect(
      resolveBrowseOutlineGeometryPath('/us/state/tx', { geometry: '/us/state/tx.json' })
    ).toBe('/us/state/tx.json');
  });

  it('falls back to states bulk for root and country browse paths', () => {
    expect(resolveBrowseOutlineGeometryPath('/', { defaultCountry: 'us' })).toBe(
      '/us/indexes/states.json'
    );
    expect(resolveBrowseOutlineGeometryPath('/', { defaultCountry: 'ca' })).toBe(
      '/ca/indexes/states.json'
    );
    expect(resolveBrowseOutlineGeometryPath('/us', {})).toBe('/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/ca', {})).toBe('/ca/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/us/state', {})).toBe('/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/us/county', {})).toBe('/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/ca/city', {})).toBe('/ca/indexes/states.json');
  });

  it('returns null when no outline can be inferred', () => {
    expect(resolveBrowseOutlineGeometryPath('/cell', { tiers: [] })).toBeNull();
  });
});
