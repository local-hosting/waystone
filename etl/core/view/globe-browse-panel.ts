import {
  isBrowsePath,
  isSingleShapePath,
  isVenueH3AtomPath,
  resolveBrowseJsonPath as resolveGlobeBrowseJsonPath,
} from './globe-paths.js';
import { canadaDivisionKind, provinceNameFromCode } from '../../adapters/canada/provinces.js';
import { stateAbbrFromCountyFips } from '../../src/census/county-state.js';
import { stateAbbrFromZipCode } from '../../src/census/zip-state-lookup.js';
import {
  compactH3CrosswalkResolutionFromCellId,
  padCompactH3CellIdForDisplay,
} from '../../../app/edge/h3-cell-id.js';
import { globeCountryOutlineUrl, globeStatesBulkUrl } from './viewer-cdn-urls.js';
import { isShapesCdnStateCountyCatalogPath } from '../../../app/edge/edge-routes.js';
import { mergeBrowseHrefHash, readBrowseTrailFromLocation } from './browse-location-hash.js';
import { normalizeShapePath } from './shape-json-panel.js';
import {
  canonicalizeGlobeBrowsePath,
  resolveGlobeLogicalBrowseTrail,
  resolveGlobeLogicalParentBrowsePath,
} from './globe-paths.js';

/** Public browse URL — strict KV (`/country/us`, not legacy `/us`). */
export function canonicalizeBrowsePath(pathname: string): string {
  const canonical = canonicalizeGlobeBrowsePath(pathname);
  return canonical ?? normalizeShapePath(pathname);
}

export type BrowseLink = {
  href: string;
  label: string;
  path?: string;
  /** Optional numeric badge shown on the right of the row (city count, cells, etc.). */
  count?: number;
};

/** Initial and incremental batch size for browse column infinite scroll. */
export const BROWSE_LINKS_BATCH_SIZE = 25;

/** Finder-style browse labels are always uppercase. */

export function formatBrowseLabel(label: string): string {
  return label.trim().toUpperCase();
}

export function formatH3CellBrowseLabel(cellId: string, tierMaxIdLength: number): string {
  return formatBrowseLabel(padCompactH3CellIdForDisplay(cellId, tierMaxIdLength));
}

export function resolveBrowseJsonPath(src: string): string {
  return resolveGlobeBrowseJsonPath(normalizeShapePath(src));
}

import type { GlobeCountry } from '../../../src/types/country-taxonomy.js';
import { ADMIN1_LAYER_SEGMENTS_PATTERN, GLOBE_COUNTRY_CODES_PATTERN } from '../../../src/types/country-taxonomy.js';

export type BrowseOutlineCountry = GlobeCountry;

/** Bulk dissolved state/province boundaries for map preview (`/country/{cc}/indexes/states.json`). */
export function resolveStatesBulkGeometryPath(country: BrowseOutlineCountry): string {
  return globeStatesBulkUrl(country);
}

export function resolveCountryOutlineGeometryPath(country: BrowseOutlineCountry): string {
  return globeCountryOutlineUrl(country);
}

/**
 * Resolve a shape JSON path for browse-catalog map outlines when the catalog JSON
 * omits an explicit `geometry` field (root manifest, country index, state list, etc.).
 */
export function resolveBrowseOutlineGeometryPath(
  catalogPath: string,
  data: Record<string, unknown>
): string | null {
  const direct =
    typeof data.geometry === 'string' && data.geometry.startsWith('/')
      ? normalizeShapePath(data.geometry)
      : null;
  if (direct) return direct;

  const path = normalizeShapePath(catalogPath);

  // Root is country-agnostic (By Country / By H3 / By Geohash), so it gets no
  // outline preview — a US default there would prefetch shapes the user never asked for.
  if (path === '/') return null;

  const countryOnly = new RegExp(`^/(${GLOBE_COUNTRY_CODES_PATTERN})$`).exec(path);
  if (countryOnly) {
    return resolveCountryOutlineGeometryPath(countryOnly[1] as BrowseOutlineCountry);
  }

  const kvCountry = new RegExp(`^/country/(${GLOBE_COUNTRY_CODES_PATTERN})$`).exec(path);
  if (kvCountry) {
    return resolveCountryOutlineGeometryPath(kvCountry[1] as BrowseOutlineCountry);
  }

  const countryLayerCatalog = new RegExp(`^/(${GLOBE_COUNTRY_CODES_PATTERN})/(county|city|zip|${ADMIN1_LAYER_SEGMENTS_PATTERN})$`).exec(path);
  if (countryLayerCatalog) {
    return resolveStatesBulkGeometryPath(countryLayerCatalog[1] as BrowseOutlineCountry);
  }

  const kvLayerCatalog = new RegExp(`^/country/(${GLOBE_COUNTRY_CODES_PATTERN})/layer/(county|city|zip|${ADMIN1_LAYER_SEGMENTS_PATTERN})$`).exec(path);
  if (kvLayerCatalog) {
    return resolveStatesBulkGeometryPath(kvLayerCatalog[1] as BrowseOutlineCountry);
  }

  if (isShapesCdnStateCountyCatalogPath(path)) {
    const stateCode = /^\/(?:country\/)?us\/state\/([a-z]{2})\/county$/.exec(path)?.[1];
    if (stateCode) {
      return `/country/us/state/${stateCode}/counties.json`;
    }
  }

  return null;
}

/** Paths the shape viewer can load without a full page reload. */
export function isClientNavPath(pathname: string): boolean {
  const path = normalizeShapePath(pathname);
  if (path.endsWith('.json')) return false;
  if (path.startsWith('/_view/')) return false;
  const isShape = isSingleShapePath(path) || isVenueH3AtomPath(path);
  return path === '/' || isBrowsePath(path) || isShape;
}


export type BrowseColumnSpec = {
  catalogPath: string;
  activeHref: string | null;
};

/** @deprecated Use resolveBrowseColumnStack */
export type BrowsePanelColumns = {
  horizontalPath: string;
  horizontalActive: string | null;
  verticalPath: string | null;
  verticalActive: string | null;
};

/** Default Finder-style trail when history does not carry one (deep links). */
export function resolveDefaultBrowseTrail(pageSrc: string): string[] {
  const path = canonicalizeBrowsePath(pageSrc);
  const logicalTrail = resolveGlobeLogicalBrowseTrail(path);
  if (logicalTrail) {
    const countyShape = /^\/(?:country\/us\/county|us\/county)\/(\d{5})$/.exec(path);
    if (countyShape?.[1]) {
      const state = stateAbbrFromCountyFips(countyShape[1]);
      if (state && logicalTrail.length === 4) {
        return [...logicalTrail, `/country/us/state/${state}/county`];
      }
    }
    const zipShape = /^\/(?:country\/us\/zip|us\/zip)\/(\d{5})$/.exec(path);
    if (zipShape?.[1]) {
      const state = stateAbbrFromZipCode(zipShape[1]);
      if (state && logicalTrail.length === 4) {
        return [...logicalTrail, `/country/us/state/${state}/zip`];
      }
    }
    return logicalTrail;
  }

  const trail: string[] = ['/'];
  if (path === '/') return trail;

  if (path === '/h3') {
    trail.push('/h3');
    return trail;
  }

  const cellTier = /^\/(?:h3|cell)\/r\d+$/.exec(path);
  if (cellTier) {
    trail.push('/h3', path);
    return trail;
  }

  const cellTierShard = /^\/(?:h3|cell)\/r\d+\/[0-9a-f]+$/.exec(path);
  if (cellTierShard) {
    const tier = path.replace(/\/[^/]+$/, '');
    trail.push('/h3', tier);
    return trail;
  }

  const h3Canonical = /^\/h3\/(?!layers$|index$)([0-9a-f]+)$/.exec(path);
  if (h3Canonical?.[1]) {
    const resolution = compactH3CrosswalkResolutionFromCellId(h3Canonical[1]);
    if (resolution !== null) {
      trail.push('/h3', `/h3/r${resolution}`);
      return trail;
    }
  }

  if (path === '/gh') {
    trail.push('/gh');
    return trail;
  }

  const geohashTier = /^\/gh\/p\d+$/.exec(path);
  if (geohashTier) {
    trail.push('/gh', path);
    return trail;
  }

  const geohashTierShard = /^\/gh\/p\d+\/[0-9b-hjkmnp-z]+$/.exec(path);
  if (geohashTierShard) {
    const tier = path.replace(/\/[^/]+$/, '');
    trail.push('/gh', tier);
    return trail;
  }

  const geohashShard = /^\/gh\/(?!p\d+$)([0-9b-hjkmnp-z]+)$/.exec(path);
  if (geohashShard?.[1]) {
    const tier = `/gh/p${geohashShard[1].length}`;
    trail.push('/gh', tier);
    return trail;
  }

  if (path === '/country/us/market/dma' || path.startsWith('/country/us/market/dma/')) {
    trail.push('/country', '/country/us', '/country/us/market', '/country/us/market/dma');
    if (path.length > '/country/us/market/dma'.length) trail.push(path);
    return trail;
  }

  if (path === '/country/us/dma' || path.startsWith('/country/us/dma/')) {
    trail.push('/country', '/country/us', '/country/us/market', '/country/us/market/dma');
    const canonical = canonicalizeMarketBrowseHref(path);
    if (canonical.length > '/country/us/market/dma'.length) trail.push(canonical);
    return trail;
  }

  if (/^\/us\/venues\/h3\/[0-9a-f]+$/.test(path)) {
    trail.push('/country/us/venues');
    return trail;
  }

  const canonical = canonicalizeBrowsePath(path);
  return canonical === '/' ? trail : ['/', canonical];
}

export function normalizeBrowseTrail(trail: string[] | null | undefined, pageSrc: string): string[] {
  const fromHash = typeof window !== 'undefined' ? readBrowseTrailFromLocation() : null;
  const source = trail ?? fromHash;
  const normalized = (source ?? [])
    .map((entry) => canonicalizeBrowsePath(entry))
    .filter((entry, index, all) => entry === '/' || (isBrowsePath(entry) && all.indexOf(entry) === index));
  if (normalized[0] !== '/') normalized.unshift('/');
  const path = normalizeShapePath(pageSrc);
  const defaultTrail = resolveDefaultBrowseTrail(path);
  if (normalized.length <= 1) return defaultTrail;

  if (path.startsWith('/h3') || path.startsWith('/gh')) {
    const trailMatches = (expected: string[]) =>
      expected.every((entry, index) => normalized[index] === entry) &&
      normalized.length <= expected.length + 1;
    if (trailMatches(defaultTrail)) {
      return normalized.slice(0, defaultTrail.length);
    }
    return defaultTrail;
  }

  const last = normalized[normalized.length - 1]!;
  if (isSingleShapePath(path) || isVenueH3AtomPath(path)) {
    const parent = parentBrowsePath(path);
    if (!parent || !normalized.includes(parent)) return defaultTrail;
    const parentIdxInDefault = defaultTrail.indexOf(parent);
    if (parentIdxInDefault === -1) return defaultTrail;
    const expectedPrefix = defaultTrail.slice(0, parentIdxInDefault + 1);
    const parentIdxInNormalized = normalized.indexOf(parent);
    const actualPrefix = normalized.slice(0, parentIdxInNormalized + 1);
    const prefixMatches =
      actualPrefix.length === expectedPrefix.length &&
      actualPrefix.every((entry, index) => entry === expectedPrefix[index]);
    if (!prefixMatches) return expectedPrefix;
    return actualPrefix;
  }

  if (isBrowsePath(path) && !normalized.includes(path)) {
    if (normalized.length > defaultTrail.length) return normalized;
    return defaultTrail;
  }

  if (!normalized.includes(last)) {
    if (normalized.length > defaultTrail.length) return normalized;
    return defaultTrail;
  }
  return normalized;
}

/** Finder-style column stack: each column lists siblings; selection opens the next column. */
export function resolveBrowseColumnStack(
  pageSrc: string,
  trail?: string[] | null
): BrowseColumnSpec[] {
  const path = normalizeShapePath(pageSrc);
  const normalizedTrail = normalizeBrowseTrail(trail, path);
  const isShape = isSingleShapePath(path) || isVenueH3AtomPath(path);
  const columns: BrowseColumnSpec[] = [];

  for (let i = 0; i < normalizedTrail.length; i++) {
    const catalogPath = normalizedTrail[i]!;
    let activeHref: string | null = null;
    if (i + 1 < normalizedTrail.length) {
      activeHref = normalizedTrail[i + 1]!;
    } else if (isShape) {
      activeHref = path;
    }
    columns.push({ catalogPath, activeHref });
  }

  return columns;
}

/** Update trail after selecting an item in column `columnIndex`. */
export function updateBrowseTrailOnSelect(
  trail: string[],
  columnIndex: number,
  selectedHref: string
): string[] {
  const selected = canonicalizeBrowsePath(selectedHref);
  const base = trail.slice(0, columnIndex + 1);
  return normalizeBrowseTrail([...base, selected], selected);
}

/** @deprecated Use resolveBrowseColumnStack */
export function resolveBrowsePanelColumns(pageSrc: string): BrowsePanelColumns {
  const stack = resolveBrowseColumnStack(pageSrc);
  const path = normalizeShapePath(pageSrc);
  if (stack.length === 0) {
    return {
      horizontalPath: '/',
      horizontalActive: null,
      verticalPath: null,
      verticalActive: null,
    };
  }
  const first = stack[0]!;
  const second = stack[1];
  const last = stack[stack.length - 1]!;
  return {
    horizontalPath: first.catalogPath,
    horizontalActive: first.activeHref,
    verticalPath: second?.catalogPath ?? (last.catalogPath !== first.catalogPath ? last.catalogPath : null),
    verticalActive: isSingleShapePath(path) || isVenueH3AtomPath(path) ? path : last.activeHref,
  };
}

export function resolveBrowseColumnLabel(
  catalogPath: string,
  data: Record<string, unknown>
): string {
  const path = normalizeShapePath(catalogPath);
  if (path === '/') return formatBrowseLabel('Global');

  if (path === '/country') return formatBrowseLabel('By Country');
  if (path === '/h3') return formatBrowseLabel('By H3');
  if (path === '/gh') return formatBrowseLabel('By Geohash');
  if (path === '/country/us/market/dma') return formatBrowseLabel('Market (DMA)');

  const countryLayerCatalog = new RegExp(`^/(${GLOBE_COUNTRY_CODES_PATTERN})/(county|city|zip|${ADMIN1_LAYER_SEGMENTS_PATTERN})$`).exec(path);
  if (countryLayerCatalog && Array.isArray(data.states)) {
    const layerLabels: Record<string, string> = {
      county: 'Counties by state',
      city:
        countryLayerCatalog[1] === 'ca'
          ? 'Cities by province or territory'
          : 'Cities by state',
      zip: 'ZIP codes by state',
      state: 'States',
      province: 'Provinces',
      territory: 'Territories',
    };
    return formatBrowseLabel(layerLabels[countryLayerCatalog[2]!] ?? 'By state');
  }

  const caAdminDetail = /^\/ca\/(?:province|territory)\/([a-z]{2})$/.exec(path);
  if (caAdminDetail) {
    const code = caAdminDetail[1]!;
    const name =
      typeof data.name === 'string' && data.name.trim()
        ? data.name
        : provinceNameFromCode(code);
    return formatBrowseLabel(name);
  }

  if (typeof data.label === 'string' && data.label.trim()) {
    return formatBrowseLabel(data.label);
  }
  if (typeof data.title === 'string' && data.title.trim()) {
    return formatBrowseLabel(data.title);
  }

  const segment = path.split('/').filter(Boolean).pop();
  if (!segment) return formatBrowseLabel('Browse');
  if (segment === 'state') return formatBrowseLabel('States');
  if (segment === 'province') return formatBrowseLabel('Provinces');
  if (segment === 'territory') return formatBrowseLabel('Territories');
  if (segment === 'county') return formatBrowseLabel('Counties');
  if (segment === 'city') return formatBrowseLabel('Cities');
  if (segment === 'zip') return formatBrowseLabel('ZIP codes');
  if (segment === 'dma') return formatBrowseLabel('DMA markets');
  return formatBrowseLabel(segment.replace(/-/g, ' '));
}

export function parentBrowsePath(src: string): string | null {
  const path = normalizeShapePath(src);
  if (path === '/country/us' || path === '/country/ca') return '/country';
  const logicalParent = resolveGlobeLogicalParentBrowsePath(path);
  if (logicalParent) return logicalParent;
  const stateCountyShape = /^\/(?:country\/us\/state|(?:us|ca)\/state)\/([a-z]{2})\/(\d{5})$/.exec(path);
  if (stateCountyShape?.[1]) return `/country/us/state/${stateCountyShape[1]}/county`;
  const countyMatch = /^\/(?:country\/us\/county|us\/county)\/(\d{5})$/.exec(path);
  if (countyMatch?.[1]) {
    const state = stateAbbrFromCountyFips(countyMatch[1]);
    return state ? `/country/us/state/${state}/county` : '/country/us/layer/county';
  }
  const zipMatch = /^\/(?:country\/us\/zip|us\/zip)\/(\d{5})$/.exec(path);
  if (zipMatch?.[1]) {
    const state = stateAbbrFromZipCode(zipMatch[1]);
    return state ? `/country/us/state/${state}/zip` : '/country/us/layer/zip';
  }
  if (path.startsWith('/country/us/market/dma/')) return '/country/us/market/dma';
  if (/^\/(?:country\/)?us\/venues\/h3\/[0-9a-f]+$/.test(path)) return '/country/us/venues';
  if (/^\/(?:h3|cell)\/r\d+\/[0-9a-f]+$/.test(path)) {
    return path.replace(/\/[^/]+$/, '');
  }
  if (/^\/(?:h3|cell)\/r\d+$/.test(path)) return '/h3';
  const h3Canonical = /^\/h3\/(?!layers$|index$)([0-9a-f]+)$/.exec(path);
  if (h3Canonical?.[1]) {
    const resolution = compactH3CrosswalkResolutionFromCellId(h3Canonical[1]);
    if (resolution !== null) return `/h3/r${resolution}`;
  }
  if (/^\/gh\/p\d+\/[0-9b-hjkmnp-z]+$/.test(path)) {
    return path.replace(/\/[^/]+$/, '');
  }
  if (/^\/gh\/p\d+$/.test(path)) return '/gh';
  const geohashCanonical = /^\/gh\/(?!p\d+$)([0-9b-hjkmnp-z]+)$/.exec(path);
  if (geohashCanonical?.[1]) return `/gh/p${geohashCanonical[1].length}`;
  if (/^\/country\/us\/state\/[a-z]{2}\/county$/.test(path)) return '/country/us/layer/county';
  if (/^\/country\/us\/state\/[a-z]{2}\/zip$/.test(path)) return '/country/us/layer/zip';
  if (/^\/country\/ca\/(?:province|territory)\/[a-z]{2}\/(?:city|cities-index)$/.test(path)) return '/country/ca/layer/city';
  if (/^\/country\/us\/state\/[a-z]{2}\/(?:city|cities-index)$/.test(path)) return '/country/us/layer/city';
  const malformedUsCity = /^\/country\/us\/city\/([a-z]{2})\/[^/]+$/.exec(path);
  if (malformedUsCity?.[1]) return `/country/us/state/${malformedUsCity[1]}/city`;
  const usPlaceShapeMatch = /^\/us\/(?:city|place)\/([a-z]{2})\/[^/]+$/.exec(path);
  if (usPlaceShapeMatch?.[1]) return `/country/us/state/${usPlaceShapeMatch[1]}/city`;
  return null;
}

function canonicalizeMarketBrowseHref(href: string): string {
  return href.replace(/^\/country\/us\/dma/, '/country/us/market/dma');
}

function indexStorageToBrowseHref(index: string): string {
  if (!index) return index;
  if (index.endsWith('/index.json')) {
    return index.slice(0, -'/index.json'.length) || '/';
  }
  if (index.endsWith('.json')) {
    return index.slice(0, -'.json'.length);
  }
  return index;
}

function cellTierBrowseHref(row: Record<string, unknown>): string {
  const index = String(row.index ?? '');
  const browseHref = indexStorageToBrowseHref(index);
  if (browseHref !== index) return browseHref;
  if (typeof row.precision === 'number') {
    return `/gh/p${row.precision}`;
  }
  if (typeof row.resolution === 'number') {
    return `/h3/r${row.resolution}`;
  }
  return index;
}

function formatCrosswalkTierLabel(row: Record<string, unknown>, fallback: string): string {
  if (typeof row.precision === 'number') return `P${row.precision}`;
  if (typeof row.resolution === 'number') return `R${row.resolution}`;
  return fallback;
}

function rowBrowseHref(row: Record<string, unknown>): string {
  const index = String(row.index ?? '').trim();
  if (index) return canonicalizeMarketBrowseHref(indexStorageToBrowseHref(index));
  const url = String(row.url ?? '').trim();
  return canonicalizeMarketBrowseHref(indexStorageToBrowseHref(url));
}

/** State/province rows navigate to the admin page (`url`), not the child catalog (`index`). */
function adminStateBrowseHref(row: Record<string, unknown>): string {
  const url = typeof row.url === 'string' ? row.url.trim() : '';
  if (url) return normalizeShapePath(url);
  return rowBrowseHref(row);
}

function canadaDivisionLayerBrowseHref(row: Record<string, unknown>, catalogPath: string): string | null {
  const code = String(row.code ?? '').toLowerCase();
  if (!code) return null;
  if (normalizeShapePath(catalogPath) !== '/country/ca/layer/city') return null;
  const kind = canadaDivisionKind(code);
  return `/country/ca/${kind}/${code}/city`;
}

/** Drill from country layer catalogs into per-state or per-province/territory child catalogs. */
function stateLayerBrowseHref(row: Record<string, unknown>, catalogPath: string): string | null {
  const code = String(row.code ?? '').toLowerCase();
  if (!code) return null;
  const normalizedCatalog = normalizeShapePath(catalogPath);
  const canadaCity = canadaDivisionLayerBrowseHref(row, catalogPath);
  if (canadaCity) return canadaCity;
  const kvMatch = /^\/country\/(us|ca)\/layer\/(county|city|zip)$/.exec(normalizedCatalog);
  if (kvMatch) {
    const country = kvMatch[1]!;
    const layer = kvMatch[2]!;
    if (country === 'ca') return null;
    return `/country/us/state/${code}/${layer}`;
  }
  const legacyMatch = /^\/(us|ca)\/(county|city|zip)$/.exec(normalizedCatalog);
  if (!legacyMatch) return null;
  const [, country, layer] = legacyMatch;
  return `/country/${country}/state/${code}/${layer}`;
}

function stateBrowseHref(row: Record<string, unknown>, catalogPath: string): string {
  return stateLayerBrowseHref(row, catalogPath) ?? adminStateBrowseHref(row);
}

function stateAdminMatch(country: string, code: string, candidate: string): boolean {
  const patterns =
    country === 'ca'
      ? [
          new RegExp(`^/country/ca/(?:province|territory)/${code}(?:/|$)`),
          new RegExp(`^/ca/(?:province|territory)/${code}(?:/|$)`),
          new RegExp(`^/country/ca/place/${code}/`),
          new RegExp(`^/ca/place/${code}/`),
          new RegExp(`^/country/ca/city/${code}/`),
          new RegExp(`^/ca/city/${code}/`),
        ]
      : [
          new RegExp(`^/country/us/state/${code}(?:/|$)`),
          new RegExp(`^/${country}/state/${code}(?:/|$)`),
          new RegExp(`^/country/us/city/${code}/`),
          new RegExp(`^/${country}/place/${code}/`),
          new RegExp(`^/${country}/city/${code}/`),
        ];
  return patterns.some((pattern) => pattern.test(candidate));
}

/** Whether a browse row should appear selected for the current trail/page target. */
export function browseSelectionMatches(linkHref: string, activeHref: string | null): boolean {
  if (!activeHref) return false;
  const link = normalizeShapePath(linkHref);
  const active = normalizeShapePath(activeHref);
  if (link === active) return true;
  if (active.startsWith(`${link}/`) || link.startsWith(`${active}/`)) return true;
  if (link === '/country' && (active === '/country' || active.startsWith('/country/'))) return true;
  if (link === '/h3' && active.startsWith('/h3')) return true;
  if (link === '/gh' && active.startsWith('/gh')) return true;
  if (link === '/country/us/market/dma' && (active === '/country/us/market/dma' || active.startsWith('/country/us/market/dma/'))) return true;
  if (link === '/country/us' && (active === '/country/us/market/dma' || active.startsWith('/country/us/market/dma/'))) return true;

  const linkAdmin = /^\/(?:country\/(?:us\/state|ca\/(?:province|territory))|us\/state|ca\/(?:province|territory))\/([a-z]{2})$/.exec(link);
  if (linkAdmin) {
    const country =
      link.startsWith('/country/us/') || link.startsWith('/us/') ? 'us' : 'ca';
    const code = linkAdmin[1]!;
    if (stateAdminMatch(country, code, active)) return true;
  }

  const linkCityCatalog =
    /^\/(?:country\/(?:us\/state|ca\/(?:province|territory))|us\/state|ca\/(?:province|territory))\/([a-z]{2})\/(?:city|cities-index)$/.exec(
      link
    );
  if (linkCityCatalog) {
    const country =
      link.startsWith('/country/us/') || link.startsWith('/us/') ? 'us' : 'ca';
    const code = linkCityCatalog[1]!;
    if (stateAdminMatch(country, code, active)) return true;
  }

  const linkStateCountyCatalog = /^\/(?:country\/us\/state|us\/state)\/([a-z]{2})\/county$/.exec(link);
  if (linkStateCountyCatalog) {
    const code = linkStateCountyCatalog[1]!;
    const countyShape = /^\/(?:country\/us\/county|us\/county)\/(\d{5})$/.exec(active);
    if (countyShape?.[1] && stateAbbrFromCountyFips(countyShape[1]) === code) return true;
  }

  const linkStateZipCatalog = /^\/(?:country\/us\/state|us\/state)\/([a-z]{2})\/zip$/.exec(link);
  if (linkStateZipCatalog) {
    const code = linkStateZipCatalog[1]!;
    const zipShape = /^\/(?:country\/us\/zip|us\/zip)\/(\d{5})$/.exec(active);
    if (zipShape?.[1] && stateAbbrFromZipCode(zipShape[1]) === code) return true;
  }

  return false;
}

export function collectBrowseLinks(data: Record<string, unknown>, src: string): BrowseLink[] {
  const links: BrowseLink[] = [];

  if (Array.isArray(data.children)) {
    for (const child of data.children) {
      if (!child || typeof child !== 'object') continue;
      const row = child as Record<string, unknown>;
      const href = String(row.url ?? row.index ?? '');
      if (!href) continue;
      links.push({
        href,
        label: formatBrowseLabel(String(row.label ?? row.id ?? href)),
        path: String(row.index ?? row.url ?? ''),
        count: typeof row.placeCount === 'number' ? row.placeCount : undefined,
      });
    }
  }

  if (Array.isArray(data.entries)) {
    for (const entry of data.entries) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      links.push({
        href: rowBrowseHref(row),
        label: formatBrowseLabel(String(row.name ?? row.slug ?? '')),
        path: String(row.index ?? row.url ?? ''),
      });
    }
  }

  for (const section of ['types', 'brands'] as const) {
    const nested = data[section];
    if (!nested || typeof nested !== 'object') continue;
    const nestedEntries = (nested as Record<string, unknown>).entries;
    if (!Array.isArray(nestedEntries)) continue;
    for (const entry of nestedEntries) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      links.push({
        href: rowBrowseHref(row),
        label: formatBrowseLabel(String(row.name ?? row.slug ?? '')),
        path: String(row.index ?? row.url ?? ''),
      });
    }
  }

  if (Array.isArray(data.states)) {
    for (const state of data.states) {
      if (!state || typeof state !== 'object') continue;
      const row = state as Record<string, unknown>;
      links.push({
        href: stateBrowseHref(row, src),
        label: formatBrowseLabel(String(row.name ?? row.code ?? '')),
        path: String(row.index ?? row.url ?? ''),
        count:
          typeof row.placeCount === 'number'
            ? row.placeCount
            : typeof row.zipCount === 'number'
              ? row.zipCount
              : typeof row.countyCount === 'number'
                ? row.countyCount
                : undefined,
      });
    }
  }

  if (Array.isArray(data.counties)) {
    for (const county of data.counties) {
      if (!county || typeof county !== 'object') continue;
      const row = county as Record<string, unknown>;
      links.push({
        href: String(row.url ?? `/country/us/county/${row.fips ?? ''}`),
        label: formatBrowseLabel(String(row.name ?? row.fips ?? '')),
        path: String(row.url ?? row.fips ?? ''),
      });
    }
  }

  if (Array.isArray(data.tiers)) {
    for (const tier of data.tiers) {
      if (!tier || typeof tier !== 'object') continue;
      const row = tier as Record<string, unknown>;
      const href = cellTierBrowseHref(row);
      if (!href) continue;
      links.push({
        href,
        label: formatBrowseLabel(
          formatCrosswalkTierLabel(row, String(row.index ?? href))
        ),
        path: String(row.index ?? href),
        count: typeof row.cellCount === 'number' ? row.cellCount : undefined,
      });
    }
  }

  if (Array.isArray(data.cells)) {
    const tierMaxCellIdLength = data.cells.reduce((max, cell) => {
      if (!cell || typeof cell !== 'object') return max;
      const id = String((cell as Record<string, unknown>).id ?? '');
      return Math.max(max, id.length);
    }, 0);
    const geohashTier = normalizeShapePath(src).startsWith('/gh/');
    for (const cell of data.cells) {
      if (!cell || typeof cell !== 'object') continue;
      const row = cell as Record<string, unknown>;
      const href = String(row.url ?? '');
      if (!href) continue;
      const cellId = String(row.id ?? href);
      links.push({
        href,
        label: geohashTier
          ? formatBrowseLabel(cellId)
          : formatH3CellBrowseLabel(cellId, tierMaxCellIdLength),
        path: href,
        count:
          !geohashTier && typeof row.zipCount === 'number' ? row.zipCount : undefined,
      });
    }
  }

  if (Array.isArray(data.regions)) {
    for (const region of data.regions) {
      if (!region || typeof region !== 'object') continue;
      const row = region as Record<string, unknown>;
      links.push({
        href: String(row.url ?? ''),
        label: formatBrowseLabel(String(row.id ?? '')),
        path: String(row.url ?? ''),
        count: typeof row.cellCount === 'number' ? row.cellCount : undefined,
      });
    }
  }

  if (Array.isArray(data.assets) && links.length === 0 && !Array.isArray(data.children)) {
    for (const asset of data.assets) {
      if (!asset || typeof asset !== 'object') continue;
      const row = asset as Record<string, unknown>;
      links.push({
        href: String(row.url ?? ''),
        label: formatBrowseLabel(String(row.name ?? row.slug ?? '')),
        path: String(row.url ?? ''),
      });
    }
  }

  // Manifest providers (e.g. DMA) are US layers — not root-level countries.
  if (normalizeShapePath(src) !== '/' && Array.isArray(data.providers)) {
    for (const provider of data.providers) {
      if (!provider || typeof provider !== 'object') continue;
      const row = provider as Record<string, unknown>;
      links.push({
        href: String(row.indexUrl ?? ''),
        label: formatBrowseLabel(String(row.label ?? row.id ?? '')),
        path: String(row.indexUrl ?? ''),
      });
    }
  }

  return links
    .map((link) => ({
      ...link,
      href: canonicalizeBrowsePath(link.href),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
}

export async function fetchBrowseDocument(src: string): Promise<Record<string, unknown>> {
  const jsonPath = resolveBrowseJsonPath(src);
  const response = await fetch(new URL(jsonPath, window.location.origin).toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to load browse JSON (${response.status})`);
  }
  return (await response.json()) as Record<string, unknown>;
}

/** Carry `#map=…` and `#browse=…` hash across browse navigations. */
export function browseHrefWithMapCamera(href: string): string {
  if (typeof window === 'undefined') return href;
  const hash = window.location.hash;
  if (!hash || hash === '#') return href;
  return mergeBrowseHrefHash(href, hash);
}

function renderBrowseColumnHead(head: HTMLElement, label: string, itemCount: number): void {
  head.replaceChildren();
  const title = document.createElement('span');
  title.className = 'browse-column-title';
  title.textContent = formatBrowseLabel(label);
  const count = document.createElement('span');
  count.className = 'browse-column-count';
  count.textContent = String(itemCount);
  head.appendChild(title);
  head.appendChild(count);
}

export function resolveBrowseColumnItemCount(
  data: Record<string, unknown>,
  links: BrowseLink[]
): number {
  if (Array.isArray(data.states)) return data.states.length;
  if (Array.isArray(data.entries)) return data.entries.length;
  if (Array.isArray(data.children)) return data.children.length;
  return links.length;
}

export function resolveBrowseLinksInitialRenderCount(
  links: BrowseLink[],
  activeHref: string | null
): number {
  if (links.length === 0) return 0;
  if (!activeHref) return Math.min(links.length, BROWSE_LINKS_BATCH_SIZE);
  const activeIndex = links.findIndex((link) =>
    browseSelectionMatches(normalizeShapePath(link.href), activeHref)
  );
  if (activeIndex < 0) return Math.min(links.length, BROWSE_LINKS_BATCH_SIZE);
  const batches = Math.ceil((activeIndex + 1) / BROWSE_LINKS_BATCH_SIZE);
  return Math.min(links.length, batches * BROWSE_LINKS_BATCH_SIZE);
}

function appendBrowseLinkRows(
  container: HTMLElement,
  links: BrowseLink[],
  activeHref: string | null,
  start: number,
  end: number
): HTMLElement | null {
  let activeRow: HTMLElement | null = null;
  for (let index = start; index < end; index++) {
    const link = links[index];
    const row = document.createElement('div');
    row.className = 'browse-row';
    const href = normalizeShapePath(link.href);
    if (browseSelectionMatches(href, activeHref)) {
      row.classList.add('is-active');
      activeRow = row;
    }

    const main = document.createElement('a');
    main.href = browseHrefWithMapCamera(href);
    main.textContent = link.label;
    row.appendChild(main);

    if (typeof link.count === 'number') {
      const count = document.createElement('span');
      count.className = 'browse-count';
      count.textContent = String(link.count);
      row.appendChild(count);
    }

    container.appendChild(row);
  }
  return activeRow;
}

export function renderBrowseLinks(
  container: HTMLElement,
  links: BrowseLink[],
  activeHref: string | null
): void {
  container.replaceChildren();
  container.onscroll = null;

  if (links.length === 0) return;

  let renderedCount = 0;
  let activeRow: HTMLElement | null = null;
  const scrollThresholdPx = 32;

  const appendRows = (targetCount: number): void => {
    const end = Math.min(targetCount, links.length);
    if (end <= renderedCount) return;
    const row = appendBrowseLinkRows(container, links, activeHref, renderedCount, end);
    if (row) activeRow = row;
    renderedCount = end;
  };

  appendRows(resolveBrowseLinksInitialRenderCount(links, activeHref));

  if (activeRow !== null) {
    (activeRow as HTMLElement).scrollIntoView({ block: 'nearest' });
  }

  const onScroll = (): void => {
    if (renderedCount >= links.length) return;
    if (
      container.scrollTop + container.clientHeight >=
      container.scrollHeight - scrollThresholdPx
    ) {
      appendRows(renderedCount + BROWSE_LINKS_BATCH_SIZE);
    }
  };

  if (renderedCount < links.length) {
    container.onscroll = onScroll;
  }
}

export async function renderBrowseColumnStack(
  container: HTMLElement,
  options: {
    pageSrc: string;
    trail?: string[] | null;
    loadDocument: (catalogPath: string) => Promise<Record<string, unknown>>;
    onSelect?: (selectedHref: string, columnIndex: number, nextTrail: string[]) => void;
  }
): Promise<{ trail: string[]; columns: BrowseColumnSpec[] }> {
  const pageSrc = normalizeShapePath(options.pageSrc);
  const trail = normalizeBrowseTrail(options.trail, pageSrc);
  const columns = resolveBrowseColumnStack(pageSrc, trail);
  container.replaceChildren();

  for (const [index, column] of columns.entries()) {
    const columnEl = document.createElement('div');
    columnEl.className = 'browse-column';

    const head = document.createElement('div');
    head.className = 'browse-column-head';

    const linksHost = document.createElement('div');
    linksHost.className = 'browse-links';

    columnEl.appendChild(head);
    columnEl.appendChild(linksHost);
    container.appendChild(columnEl);

    try {
      const data = await options.loadDocument(column.catalogPath);
      const links = collectBrowseLinks(data, column.catalogPath);
      renderBrowseColumnHead(
        head,
        resolveBrowseColumnLabel(column.catalogPath, data),
        resolveBrowseColumnItemCount(data, links)
      );
      renderBrowseLinks(linksHost, links, column.activeHref);
      for (const anchor of linksHost.querySelectorAll('a')) {
        anchor.dataset.browseColumn = String(index);
      }
    } catch (error) {
      renderBrowseColumnHead(head, resolveBrowseColumnLabel(column.catalogPath, {}), 0);
      linksHost.textContent = error instanceof Error ? error.message : String(error);
    }
  }

  if (options.onSelect) {
    container.onclick = (event) => {
      const mouseEvent = event as MouseEvent;
      if (mouseEvent.defaultPrevented) return;
      if (mouseEvent.button !== 0) return;
      if (mouseEvent.metaKey || mouseEvent.ctrlKey || mouseEvent.shiftKey || mouseEvent.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const columnIndex = Number(anchor.dataset.browseColumn);
      if (!Number.isFinite(columnIndex)) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      event.preventDefault();
      const selected = normalizeShapePath(new URL(href, window.location.origin).pathname);
      options.onSelect?.(selected, columnIndex, updateBrowseTrailOnSelect(trail, columnIndex, selected));
    };
  }

  return { trail, columns };
}
