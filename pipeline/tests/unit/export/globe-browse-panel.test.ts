import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  browseHrefWithMapCamera,
  browseSelectionMatches,
  formatH3CellBrowseLabel,
  collectBrowseLinks,
  isClientNavPath,
  parentBrowsePath,
  resolveBrowseColumnStack,
  resolveBrowseOutlineGeometryPath,
  resolveBrowseColumnLabel,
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
      label: 'R2',
      path: '/cell/r2/index.json',
      count: 165,
    });
    expect(links[1]).toMatchObject({
      href: '/cell/r5',
      label: 'R5',
      count: 16945,
    });
  });

  it('pads short compact cell ids in browse labels', () => {
    expect(formatH3CellBrowseLabel('820c2', 6)).toBe('820C20');
    expect(formatH3CellBrowseLabel('830c25', 6)).toBe('830C25');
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
      label: '820C00',
      count: 7,
    });
    expect(links[1]).toMatchObject({
      href: '/cell/r2/820c07',
      label: '820C07',
      count: 8,
    });
  });


  it('maps canada city state catalog index shards to browse hrefs', () => {
    const links = collectBrowseLinks(
      {
        version: 1,
        label: 'Cities by province or territory',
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
      '/country/ca/layer/city'
    );

    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({
      href: '/country/ca/province/qc/city',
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
      '/country/us/layer/city'
    );

    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({
      href: '/country/us/state/ct/city',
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
      '/country/us/layer/county'
    );
    expect(countyLinks[0]).toMatchObject({ href: '/country/us/state/ct/county', count: 9 });

    const zipLinks = collectBrowseLinks(
      {
        version: 1,
        label: 'ZIP codes',
        states: [{ code: 'ct', name: 'Connecticut', url: '/us/state/ct', zipCount: 280 }],
      },
      '/country/us/layer/zip'
    );
    expect(zipLinks[0]).toMatchObject({ href: '/country/us/state/ct/zip', count: 280 });
  });

  it('highlights state layer catalog rows for child county and zip shapes', () => {
    expect(browseSelectionMatches('/country/us/state/ct/county', '/country/us/county/09110')).toBe(true);
    setZipStateLookup({ '06001': 'ct' });
    expect(browseSelectionMatches('/country/us/state/ct/zip', '/country/us/zip/06001')).toBe(true);
  });

  it('highlights state rows when active trail is a child catalog or shape', () => {
    expect(browseSelectionMatches('/country/us/state/ma', '/country/us/state/ma/city')).toBe(true);
    expect(browseSelectionMatches('/country/us/state/ma', '/country/us/city/ma/boston')).toBe(true);
    expect(browseSelectionMatches('/country/us/state/ar', '/country/us/state/ar/city/alexander')).toBe(true);
    expect(browseSelectionMatches('/country/ca/province/qc', '/country/ca/province/qc/cities-index')).toBe(true);
    expect(browseSelectionMatches('/country/ca/province/qc', '/country/ca/place/qc/aguanish')).toBe(true);
    expect(browseSelectionMatches('/country/ca/province/qc/city', '/country/ca/province/qc/cities-index')).toBe(true);
    expect(browseSelectionMatches('/country/us/state/ct', '/country/us/state/ma/city')).toBe(false);
  });

  it('truncates browse trail when selecting a parent column row', () => {
    const trail = ['/', '/country/us', '/country/us/layer/state', '/country/us/state/ma', '/country/us/state/ma/city'];
    expect(updateBrowseTrailOnSelect(trail, 2, '/country/us/state/ma')).toEqual([
      '/',
      '/country/us',
      '/country/us/layer/state',
      '/country/us/state/ma',
    ]);
  });

  it('resolves parent browse paths for cell tiers and shards', () => {
    expect(parentBrowsePath('/cell/r2')).toBe('/cell');
    expect(parentBrowsePath('/cell/r2/820c0')).toBe('/cell/r2');
    expect(parentBrowsePath('/cell')).toBeNull();
    expect(parentBrowsePath('/country/us/county/02013')).toBe('/country/us/state/ak/county');
    expect(parentBrowsePath('/us/state/ma/city')).toBe('/country/us/layer/city');
    expect(parentBrowsePath('/country/us/city/ma/boston')).toBe('/country/us/state/ma/city');
    expect(parentBrowsePath('/country/us/state/ar/city/alexander')).toBe('/country/us/state/ar/city');
    expect(parentBrowsePath('/country/us/state/ar/city/alexander')).toBe('/country/us/state/ar/city');
    expect(parentBrowsePath('/us/state/ma/county')).toBe('/country/us/layer/county');
    expect(parentBrowsePath('/us/state/ma/zip')).toBe('/country/us/layer/zip');
    expect(parentBrowsePath('/country/us/state/me/23009')).toBe('/country/us/state/me/county');
  });

  it('appends map camera hash to browse hrefs when present', () => {
    vi.stubGlobal('window', {
      location: { hash: '#map=8/38.5/-98.2/45/-12' },
    });
    expect(browseHrefWithMapCamera('/country/us/county/02013')).toBe(
      '/country/us/county/02013#map=8/38.5/-98.2/45/-12'
    );

    vi.stubGlobal('window', { location: { hash: '' } });
    expect(browseHrefWithMapCamera('/country/us/county/02013')).toBe('/country/us/county/02013');
  });

  it('does not list manifest providers as root countries', () => {
    const links = collectBrowseLinks(
      {
        children: [{ id: 'us', label: 'United States', url: '/country/us', index: '/country/us' }],
        providers: [{ id: 'dma', label: 'DMA', indexUrl: '/markets/dma' }],
      },
      '/'
    );

    expect(links.map((link) => link.label)).toEqual(['UNITED STATES']);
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
    expect(resolveDefaultBrowseTrail('/markets/dma')).toEqual(['/', '/country/us', '/markets/dma']);
    expect(resolveDefaultBrowseTrail('/markets/dma/austin')).toEqual([
      '/',
      '/country/us',
      '/markets/dma',
    ]);
    expect(resolveBrowseColumnStack('/markets/dma')).toEqual([
      { catalogPath: '/', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/markets/dma' },
      { catalogPath: '/markets/dma', activeHref: null },
    ]);
  });

  it('classifies client-nav paths for in-app routing', () => {
    expect(isClientNavPath('/')).toBe(true);
    expect(isClientNavPath('/country/us/layer/county')).toBe(true);
    expect(isClientNavPath('/country/us/county/02013')).toBe(true);
    expect(isClientNavPath('/country/us/state/ak')).toBe(true);
    expect(isClientNavPath('/country/us/layer/county/index.json')).toBe(false);
    expect(isClientNavPath('/_view/shape.js')).toBe(false);
  });

  it('keeps country context in cell shard browse trails', () => {
    expect(resolveDefaultBrowseTrail('/cell/r3/830c25')).toEqual([
      '/',
      '/country/us',
      '/cell',
      '/cell/r3',
    ]);
    expect(
      resolveBrowseColumnStack('/cell/r1/810c', ['/', '/country/us', '/cell', '/cell/r1'])
    ).toEqual([
      { catalogPath: '/', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/cell' },
      { catalogPath: '/cell', activeHref: '/cell/r1' },
      { catalogPath: '/cell/r1', activeHref: '/cell/r1/810c' },
    ]);
    expect(browseSelectionMatches('/country/us', '/cell/r3/830c25')).toBe(true);
  });

  it('keeps cell tier in browse trail when selecting r2 from /cell', () => {
    expect(updateBrowseTrailOnSelect(['/', '/cell'], 1, '/cell/r2')).toEqual([
      '/',
      '/cell',
      '/cell/r2',
    ]);
    expect(resolveBrowseColumnStack('/cell/r2')).toEqual([
      { catalogPath: '/', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/cell' },
      { catalogPath: '/cell', activeHref: '/cell/r2' },
      { catalogPath: '/cell/r2', activeHref: null },
    ]);
    expect(resolveBrowseColumnStack('/cell/r2', ['/', '/cell'])).toEqual([
      { catalogPath: '/', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/cell' },
      { catalogPath: '/cell', activeHref: '/cell/r2' },
      { catalogPath: '/cell/r2', activeHref: null },
    ]);
  });

  it('builds finder-style column stacks from browse trails', () => {
    expect(resolveDefaultBrowseTrail('/country/us')).toEqual(['/', '/country/us']);
    expect(resolveDefaultBrowseTrail('/country/us/state/ar/county')).toEqual([
      '/',
      '/country/us',
      '/country/us/layer/county',
      '/country/us/state/ar/county',
    ]);
    expect(resolveBrowseColumnStack('/country/us/state/ar/county')).toEqual([
      { catalogPath: '/', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/country/us/layer/county' },
      { catalogPath: '/country/us/layer/county', activeHref: '/country/us/state/ar/county' },
      { catalogPath: '/country/us/state/ar/county', activeHref: null },
    ]);
    expect(resolveDefaultBrowseTrail('/country/ca/province/nl/city')).toEqual([
      '/',
      '/country/ca',
      '/country/ca/layer/city',
      '/country/ca/province/nl/city',
    ]);
    expect(resolveBrowseColumnStack('/country/us/county/01001')).toEqual([
      { catalogPath: '/', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/country/us/layer/county' },
      { catalogPath: '/country/us/layer/county', activeHref: '/country/us/state/al/county' },
      { catalogPath: '/country/us/state/al/county', activeHref: '/country/us/county/01001' },
    ]);
    expect(resolveDefaultBrowseTrail('/country/us/state/ar/city/alexander')).toEqual([
      '/',
      '/country/us',
      '/country/us/layer/city',
      '/country/us/state/ar/city',
    ]);
    expect(resolveBrowseColumnStack('/country/us/state/ar/city/alexander')).toEqual([
      { catalogPath: '/', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/country/us/layer/city' },
      { catalogPath: '/country/us/layer/city', activeHref: '/country/us/state/ar/city' },
      { catalogPath: '/country/us/state/ar/city', activeHref: '/country/us/state/ar/city/alexander' },
    ]);
  });
});



  it('canonicalizes legacy country hrefs from root manifest', () => {
    const links = collectBrowseLinks(
      {
        children: [
          {
            id: 'us',
            label: 'United States',
            url: '/us',
            index: '/us',
          },
        ],
      },
      '/'
    );
    expect(links[0]).toMatchObject({
      href: '/country/us',
      label: 'UNITED STATES',
    });
  });

describe('browse label formatting', () => {
  it('lists city entries on canada province admin pages', () => {
    const links = collectBrowseLinks(
      {
        label: 'Saskatchewan cities',
        entries: [
          {
            slug: 'saskatoon',
            name: 'Saskatoon',
            url: '/ca/place/sk/saskatoon',
          },
        ],
      },
      '/ca/province/sk'
    );
    expect(links[0]).toMatchObject({
      href: '/country/ca/province/sk/city/saskatoon',
      label: 'SASKATOON',
    });
  });

  it('uses province name for canada admin detail column headers', () => {
    expect(
      resolveBrowseColumnLabel('/ca/province/sk', {
        state: 'sk',
        name: 'Saskatchewan',
      })
    ).toBe('SASKATCHEWAN');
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
    expect(resolveBrowseOutlineGeometryPath('/country/us', {})).toBe('/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/country/ca', {})).toBe('/ca/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/country/us/layer/state', {})).toBe('/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/country/us/layer/county', {})).toBe('/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/country/ca/layer/city', {})).toBe('/ca/indexes/states.json');
  });

  it('returns null when no outline can be inferred', () => {
    expect(resolveBrowseOutlineGeometryPath('/cell', { tiers: [] })).toBeNull();
  });
});
