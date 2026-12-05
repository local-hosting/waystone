import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  canonicalizeBrowsePath,
  browseHrefWithMapCamera,
  browseSelectionMatches,
  formatH3CellBrowseLabel,
  collectBrowseLinks,
  isClientNavPath,
  parentBrowsePath,
  BROWSE_LINKS_BATCH_SIZE,
  resolveBrowseLinksInitialRenderCount,
  resolveBrowseColumnStack,
  resolveBrowseOutlineGeometryPath,
  resolveBrowseColumnLabel,
  resolveBrowseColumnItemCount,
  resolveDefaultBrowseTrail,
  updateBrowseTrailOnSelect,
} from '../../../core/view/globe-browse-panel.js';
import { setZipStateLookup } from '../../../src/census/zip-state-lookup.js';

describe('globe-browse-panel cell crosswalk', () => {
  it('labels the root browse column Global', () => {
    expect(resolveBrowseColumnLabel('/', {})).toBe('GLOBAL');
  });

  it('counts browse column rows from catalog arrays', () => {
    expect(
      resolveBrowseColumnItemCount({ states: [{ code: 'ak' }, { code: 'al' }] }, [
        { href: '/x', label: 'X' },
      ])
    ).toBe(2);
    expect(
      resolveBrowseColumnItemCount({ children: [{ id: 'a' }] }, [
        { href: '/a', label: 'A' },
        { href: '/b', label: 'B' },
      ])
    ).toBe(1);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists resolution tiers from /h3/index.json', () => {
    const links = collectBrowseLinks(
      {
        version: 2,
        tiers: [
          {
            resolution: 2,
            cellCount: 165,
            index: '/h3/r2/index.json',
          },
          {
            resolution: 5,
            cellCount: 16945,
            index: '/h3/r5/index.json',
          },
        ],
      },
      '/h3'
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      href: '/h3/r2',
      label: 'R2',
      path: '/h3/r2/index.json',
      count: 165,
    });
    expect(links[1]).toMatchObject({
      href: '/h3/r5',
      label: 'R5',
      count: 16945,
    });
  });


  it('lists precision tiers from /gh/index.json', () => {
    const links = collectBrowseLinks(
      {
        version: 2,
        tiers: [
          { precision: 4, cellCount: 9914, index: '/gh/p4/index.json' },
          { precision: 6, cellCount: 16945, index: '/gh/p6/index.json' },
        ],
      },
      '/gh'
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      href: '/gh/p4',
      label: 'P4',
      path: '/gh/p4/index.json',
      count: 9914,
    });
    expect(links[1]).toMatchObject({ href: '/gh/p6', label: 'P6', count: 16945 });
  });

  it('resolves geohash browse trails without country prefix', () => {
    expect(resolveDefaultBrowseTrail('/gh/p6/9q8yyk')).toEqual(['/', '/gh', '/gh/p6']);
    expect(parentBrowsePath('/gh/p6')).toBe('/gh');
    expect(parentBrowsePath('/gh/p6/9q8yyk')).toBe('/gh/p6');
    expect(resolveDefaultBrowseTrail('/geohash/p6/9q8yyk')).toEqual(['/', '/gh', '/gh/p6']);
    expect(canonicalizeBrowsePath('/geohash')).toBe('/gh');
    expect(resolveBrowseColumnStack('/gh/p6')).toEqual([
      { catalogPath: '/', activeHref: '/gh' },
      { catalogPath: '/gh', activeHref: '/gh/p6' },
      { catalogPath: '/gh/p6', activeHref: '/gh/p6' },
    ]);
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
          { id: '820c0', url: '/h3/r2/820c0', zipCount: 7 },
          { id: '820c07', url: '/h3/r2/820c07', zipCount: 8 },
        ],
      },
      '/h3/r2'
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      href: '/h3/r2/820c0',
      label: '820C00',
      count: 7,
    });
    expect(links[1]).toMatchObject({
      href: '/h3/r2/820c07',
      label: '820C07',
      count: 8,
    });
  });

  it('omits zip crosswalk counts from geohash cell rows', () => {
    const links = collectBrowseLinks(
      {
        version: 1,
        cells: [{ id: '87zdjb', url: '/gh/p6/87zdjb', zipCount: 4 }],
      },
      '/gh/p6'
    );

    expect(links).toEqual([
      {
        href: '/gh/p6/87zdjb',
        label: '87ZDJB',
        path: '/gh/p6/87zdjb',
        count: undefined,
      },
    ]);
  });

  it('collects all geohash cells without a hard cap', () => {
    const cells = Array.from({ length: 120 }, (_, index) => ({
      id: `cell-${index}`,
      url: `/gh/p6/cell-${index}`,
    }));
    const links = collectBrowseLinks({ version: 1, cells }, '/gh/p6');
    expect(links).toHaveLength(120);
    expect(links.find((link) => link.href === '/gh/p6/cell-119')).toMatchObject({
      href: '/gh/p6/cell-119',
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
    expect(browseSelectionMatches('/country/ca/province/qc', '/country/ca/province/qc/city/cities-index')).toBe(true);
    expect(browseSelectionMatches('/country/ca/province/qc', '/country/ca/province/qc/city/aguanish')).toBe(true);
    expect(browseSelectionMatches('/country/ca/province/qc/city', '/country/ca/province/qc/city/cities-index')).toBe(true);
    expect(browseSelectionMatches('/country/us/state/ct', '/country/us/state/ma/city')).toBe(false);
  });

  it('truncates browse trail when selecting a parent column row', () => {
    const trail = ['/', '/country', '/country/us', '/country/us/layer/state', '/country/us/state/ma', '/country/us/state/ma/city'];
    expect(updateBrowseTrailOnSelect(trail, 3, '/country/us/state/ma')).toEqual([
      '/',
      '/country',
      '/country/us',
      '/country/us/layer/state',
      '/country/us/state/ma',
    ]);
  });

  it('resolves parent browse paths for cell tiers and shards', () => {
    expect(parentBrowsePath('/h3/r2')).toBe('/h3');
    expect(parentBrowsePath('/h3/r2/820c0')).toBe('/h3/r2');
    expect(parentBrowsePath('/h3')).toBeNull();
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

  it('sorts browse links alphabetically by label', () => {
    const links = collectBrowseLinks(
      {
        children: [
          { id: 'h3', label: 'By H3', url: '/h3', index: '/h3' },
          { id: 'country', label: 'By Country', url: '/country', index: '/country' },
          { id: 'geohash', label: 'By Geohash', url: '/gh', index: '/gh' },
        ],
      },
      '/'
    );
    expect(links.map((link) => link.label)).toEqual(['BY COUNTRY', 'BY GEOHASH', 'BY H3']);
  });

  it('sorts country layer children alphabetically', () => {
    const links = collectBrowseLinks(
      {
        children: [
          { id: 'county', label: 'Counties', url: '/country/us/layer/county', index: '/country/us/layer/county' },
          { id: 'state', label: 'States', url: '/country/us/layer/state', index: '/country/us/layer/state' },
          { id: 'city', label: 'Cities', url: '/country/us/layer/city', index: '/country/us/layer/city' },
          { id: 'zip', label: 'ZIP codes', url: '/country/us/layer/zip', index: '/country/us/layer/zip' },
          {
            id: 'market',
            label: 'Market (DMA)',
            url: '/country/us/market/dma',
            index: '/country/us/market/dma',
          },
        ],
      },
      '/country/us'
    );
    expect(links.map((link) => link.label)).toEqual([
      'CITIES',
      'COUNTIES',
      'MARKET (DMA)',
      'STATES',
      'ZIP CODES',
    ]);
  });

  it('does not list manifest providers as root countries', () => {
    const links = collectBrowseLinks(
      {
        children: [{ id: 'us', label: 'United States', url: '/country/us', index: '/country/us' }],
        providers: [{ id: 'dma', label: 'Market (DMA)', indexUrl: '/country/us/market/dma' }],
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
        entries: [{ slug: 'austin', url: '/country/us/dma/austin.json' }],
      },
      '/country/us/market/dma'
    );

    expect(links[0]).toMatchObject({
      href: '/country/us/market/dma/austin',
      path: '/country/us/dma/austin.json',
    });
  });

  it('routes DMA browse under United States', () => {
    expect(resolveDefaultBrowseTrail('/country/us/market/dma')).toEqual(['/', '/country', '/country/us', '/country/us/market', '/country/us/market/dma']);
    expect(resolveDefaultBrowseTrail('/country/us/market/dma/austin')).toEqual(['/', '/country', '/country/us', '/country/us/market', '/country/us/market/dma', '/country/us/market/dma/austin']);
    expect(resolveBrowseColumnStack('/country/us/market/dma')).toEqual([
      { catalogPath: '/', activeHref: '/country' },
      { catalogPath: '/country', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/country/us/market' },
      { catalogPath: '/country/us/market', activeHref: '/country/us/market/dma' },
      { catalogPath: '/country/us/market/dma', activeHref: null },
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
    expect(resolveDefaultBrowseTrail('/h3/r3/830c25')).toEqual(['/', '/h3', '/h3/r3']);
    expect(
      resolveBrowseColumnStack('/h3/r1/810c', ['/', '/h3', '/h3/r1'])
    ).toEqual([
      { catalogPath: '/', activeHref: '/h3' },
      { catalogPath: '/h3', activeHref: '/h3/r1' },
      { catalogPath: '/h3/r1', activeHref: '/h3/r1/810c' },
    ]);
    expect(browseSelectionMatches('/h3', '/h3/r3/830c25')).toBe(true);
  });

  it('keeps cell tier in browse trail when selecting r2 from /h3', () => {
    expect(updateBrowseTrailOnSelect(['/', '/h3'], 1, '/h3/r2')).toEqual([
      '/',
      '/h3',
      '/h3/r2',
    ]);
    expect(resolveBrowseColumnStack('/h3/r2')).toEqual([
      { catalogPath: '/', activeHref: '/h3' },
      { catalogPath: '/h3', activeHref: '/h3/r2' },
      { catalogPath: '/h3/r2', activeHref: null },
    ]);
    expect(resolveBrowseColumnStack('/h3/r2', ['/', '/h3'])).toEqual([
      { catalogPath: '/', activeHref: '/h3' },
      { catalogPath: '/h3', activeHref: '/h3/r2' },
      { catalogPath: '/h3/r2', activeHref: null },
    ]);
  });

  it('builds finder-style column stacks from browse trails', () => {
    expect(resolveDefaultBrowseTrail('/country/us')).toEqual(['/', '/country', '/country/us']);
    expect(resolveDefaultBrowseTrail('/country/us/state/ar/county')).toEqual([
      '/',
      '/country',
      '/country/us',
      '/country/us/layer/county',
      '/country/us/state/ar/county',
    ]);
    expect(resolveBrowseColumnStack('/country/us/state/ar/county')).toEqual([
      { catalogPath: '/', activeHref: '/country' },
      { catalogPath: '/country', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/country/us/layer/county' },
      { catalogPath: '/country/us/layer/county', activeHref: '/country/us/state/ar/county' },
      { catalogPath: '/country/us/state/ar/county', activeHref: null },
    ]);
    expect(resolveDefaultBrowseTrail('/country/ca/province/nl/city')).toEqual([
      '/',
      '/country',
      '/country/ca',
      '/country/ca/layer/city',
      '/country/ca/province/nl/city',
    ]);
    expect(resolveBrowseColumnStack('/country/us/county/01001')).toEqual([
      { catalogPath: '/', activeHref: '/country' },
      { catalogPath: '/country', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/country/us/layer/county' },
      { catalogPath: '/country/us/layer/county', activeHref: '/country/us/state/al/county' },
      { catalogPath: '/country/us/state/al/county', activeHref: '/country/us/county/01001' },
    ]);
    expect(resolveDefaultBrowseTrail('/country/us/state/ar/city/alexander')).toEqual([
      '/',
      '/country',
      '/country/us',
      '/country/us/layer/city',
      '/country/us/state/ar/city',
    ]);
    expect(resolveBrowseColumnStack('/country/us/state/ar/city/alexander')).toEqual([
      { catalogPath: '/', activeHref: '/country' },
      { catalogPath: '/country', activeHref: '/country/us' },
      { catalogPath: '/country/us', activeHref: '/country/us/layer/city' },
      { catalogPath: '/country/us/layer/city', activeHref: '/country/us/state/ar/city' },
      { catalogPath: '/country/us/state/ar/city', activeHref: '/country/us/state/ar/city/alexander' },
    ]);
  });
});



describe('globe-browse-panel infinite scroll', () => {
  it('defaults initial render count to one batch', () => {
    const links = Array.from({ length: 80 }, (_, index) => ({
      href: `/gh/p6/cell-${index}`,
      label: `CELL-${index}`,
    }));
    expect(resolveBrowseLinksInitialRenderCount(links, null)).toBe(BROWSE_LINKS_BATCH_SIZE);
  });

  it('renders enough batches to include the active row', () => {
    const links = Array.from({ length: 80 }, (_, index) => ({
      href: `/gh/p6/cell-${index}`,
      label: `CELL-${index}`,
    }));
    expect(resolveBrowseLinksInitialRenderCount(links, '/gh/p6/cell-39')).toBe(50);
    expect(resolveBrowseLinksInitialRenderCount(links, '/gh/p6/cell-0')).toBe(BROWSE_LINKS_BATCH_SIZE);
  });
});

describe('globe-browse-panel legacy hrefs', () => {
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
      resolveBrowseOutlineGeometryPath('/us/state/tx', { geometry: '/country/us/state/tx.json' })
    ).toBe('/country/us/state/tx.json');
  });

  it('falls back to states bulk for country browse paths', () => {
    expect(resolveBrowseOutlineGeometryPath('/country/us', {})).toBe('/country/us/indexes/country.json');
    expect(resolveBrowseOutlineGeometryPath('/country/ca', {})).toBe('/country/ca/indexes/country.json');
    expect(resolveBrowseOutlineGeometryPath('/country/us/layer/state', {})).toBe('/country/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/country/us/layer/county', {})).toBe('/country/us/indexes/states.json');
    expect(resolveBrowseOutlineGeometryPath('/country/ca/layer/city', {})).toBe('/country/ca/indexes/states.json');
  });

  it('resolves per-state county collections for state county catalogs', () => {
    expect(resolveBrowseOutlineGeometryPath('/country/us/state/ct/county', {})).toBe(
      '/country/us/state/ct/counties.json'
    );
    expect(resolveBrowseOutlineGeometryPath('/us/state/co/county', {})).toBe(
      '/country/us/state/co/counties.json'
    );
  });

  it('returns null when no outline can be inferred', () => {
    expect(resolveBrowseOutlineGeometryPath('/h3', { tiers: [] })).toBeNull();
  });

  it('returns null at the country-agnostic root so no shapes are prefetched', () => {
    expect(resolveBrowseOutlineGeometryPath('/', { defaultCountry: 'us' })).toBeNull();
    expect(resolveBrowseOutlineGeometryPath('/', { defaultCountry: 'ca' })).toBeNull();
  });
});
