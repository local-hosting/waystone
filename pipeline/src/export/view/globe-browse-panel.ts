import {
  isBrowsePath,
  isSingleShapePath,
  isVenueH3AtomPath,
  resolveBrowseJsonPath as resolveGlobeBrowseJsonPath,
} from './globe-paths.js';
import { canadaAdminDivisionKind } from '../../../adapters/canada/provinces.js';
import { stateAbbrFromCountyFips } from '../../census/county-state.js';
import { stateAbbrFromZipCode } from '../../census/zip-state-lookup.js';
import { normalizeShapePath } from './shape-json-panel.js';

export type BrowseLink = {
  href: string;
  label: string;
  path?: string;
  /** Optional numeric badge shown on the right of the row (places, cells, etc.). */
  count?: number;
};

export function resolveBrowseJsonPath(src: string): string {
  return resolveGlobeBrowseJsonPath(normalizeShapePath(src));
}

export type BrowseOutlineCountry = 'us' | 'ca';

/** Bulk dissolved state/province boundaries for map preview (`/{country}/indexes/states.json`). */
export function resolveStatesBulkGeometryPath(country: BrowseOutlineCountry): string {
  return `/${country}/indexes/states.json`;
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

  if (path === '/') {
    const defaultCountry = data.defaultCountry;
    const country: BrowseOutlineCountry =
      defaultCountry === 'ca' || defaultCountry === 'us' ? defaultCountry : 'us';
    return resolveStatesBulkGeometryPath(country);
  }

  const countryOnly = /^\/(us|ca)$/.exec(path);
  if (countryOnly) {
    return resolveStatesBulkGeometryPath(countryOnly[1] as BrowseOutlineCountry);
  }

  const countryLayerCatalog = /^\/(us|ca)\/(county|city|zip|state|province|territory)$/.exec(path);
  if (countryLayerCatalog) {
    return resolveStatesBulkGeometryPath(countryLayerCatalog[1] as BrowseOutlineCountry);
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

function countryCodeFromPath(path: string): 'us' | 'ca' | null {
  const code = path.split('/').filter(Boolean)[0]?.toLowerCase();
  return code === 'us' || code === 'ca' ? code : null;
}

/** Default Finder-style trail when history does not carry one (deep links). */
export function resolveDefaultBrowseTrail(pageSrc: string): string[] {
  const path = normalizeShapePath(pageSrc);
  const trail: string[] = ['/'];
  if (path === '/') return trail;

  const cc = countryCodeFromPath(path);
  if (cc) {
    trail.push(`/${cc}`);
    if (path === `/${cc}`) return trail;

    const countyCatalog = new RegExp(`^\\/${cc}\\/county$`).exec(path);
    if (countyCatalog) {
      trail.push(path);
      return trail;
    }

    const caAdminCatalog = new RegExp(`^\\/${cc}\\/(province|territory)$`).exec(path);
    if (caAdminCatalog) {
      trail.push(path);
      return trail;
    }

    const stateCatalog = new RegExp(`^\\/${cc}\\/state$`).exec(path);
    if (stateCatalog) {
      trail.push(path);
      return trail;
    }

    const layerCatalog = new RegExp(`^\\/${cc}\\/(city|zip)$`).exec(path);
    if (layerCatalog) {
      trail.push(path);
      return trail;
    }

    const stateCounty = new RegExp(`^\\/${cc}\\/state\\/([a-z]{2})\\/county$`).exec(path);
    if (stateCounty) {
      trail.push(`/${cc}/county`, path);
      return trail;
    }

    const caAdminLayer = new RegExp(
      `^\\/${cc}\\/(province|territory)\\/([a-z]{2})\\/(?:city|cities-index)$`
    ).exec(path);
    if (caAdminLayer) {
      const kind = caAdminLayer[1]!;
      trail.push(`/${cc}/${kind}`, path);
      return trail;
    }

    const caAdminPage = new RegExp(`^\\/${cc}\\/(province|territory)\\/([a-z]{2})$`).exec(path);
    if (caAdminPage) {
      trail.push(`/${cc}/${caAdminPage[1]!}`, path);
      return trail;
    }

    const stateLayer = new RegExp(`^\\/${cc}\\/state\\/([a-z]{2})\\/(city|zip|cities-index)$`).exec(path);
    if (stateLayer) {
      const layer = stateLayer[2]!;
      const catalogLayer = layer === 'cities-index' ? 'city' : layer;
      trail.push(`/${cc}/${catalogLayer}`, path);
      return trail;
    }

    const statePage = new RegExp(`^\\/${cc}\\/state\\/([a-z]{2})$`).exec(path);
    if (statePage) {
      trail.push(`/${cc}/state`, path);
      return trail;
    }

    const countyShape = /^\/us\/county\/(\d{5})$/.exec(path);
    if (countyShape?.[1]) {
      const state = stateAbbrFromCountyFips(countyShape[1]);
      if (state) {
        trail.push('/us/county', `/us/state/${state}/county`);
      } else {
        trail.push('/us/county');
      }
      return trail;
    }

    const zipShape = /^\/us\/zip\/(\d{5})$/.exec(path);
    if (zipShape?.[1]) {
      const state = stateAbbrFromZipCode(zipShape[1]);
      if (state) {
        trail.push('/us/zip', `/us/state/${state}/zip`);
      } else {
        trail.push('/us/zip');
      }
      return trail;
    }

    const cityShape = /^\/us\/city\/([a-z]{2})\/[^/]+$/.exec(path);
    if (cityShape?.[1]) {
      trail.push('/us/city', `/us/state/${cityShape[1]}/city`);
      return trail;
    }

    const caPlace = /^\/ca\/place\/([a-z]{2})\/[^/]+$/.exec(path);
    if (caPlace?.[1]) {
      const kind = canadaAdminDivisionKind(caPlace[1]);
      trail.push('/ca/city', `/ca/${kind}/${caPlace[1]}/city`);
      return trail;
    }
  }

  if (path === '/ca/city') {
    trail.push('/ca', path);
    return trail;
  }

  const caProvinceCity = /^\/ca\/(?:province|territory)\/([a-z]{2})\/(?:city|cities-index)$/.exec(path);
  if (caProvinceCity) {
    const kind = canadaAdminDivisionKind(caProvinceCity[1]!);
    trail.push('/ca', '/ca/city', `/ca/${kind}/${caProvinceCity[1]}/city`);
    return trail;
  }

  if (path === '/cell') {
    trail.push(path);
    return trail;
  }

  const cellTier = /^\/cell\/r\d+$/.exec(path);
  if (cellTier) {
    trail.push('/cell', path);
    return trail;
  }

  const cellShard = /^\/cell\/r\d+\/[0-9a-f]+$/.exec(path);
  if (cellShard) {
    const tier = path.replace(/\/[^/]+$/, '');
    trail.push('/cell', tier);
    return trail;
  }

  if (path === '/markets/dma') {
    trail.push('/us', path);
    return trail;
  }

  if (/^\/markets\/dma\/[^/]+$/.test(path)) {
    trail.push('/us', '/markets/dma');
    return trail;
  }

  if (/^\/us\/venues\/h3\/[0-9a-f]+$/.test(path)) {
    trail.push('/us/venues');
    return trail;
  }

  let acc = '';
  for (const segment of path.split('/').filter(Boolean)) {
    acc += `/${segment}`;
    if (isBrowsePath(acc) && !trail.includes(acc)) trail.push(acc);
  }
  return trail.length > 1 ? trail : ['/', path];
}

export function normalizeBrowseTrail(trail: string[] | null | undefined, pageSrc: string): string[] {
  const normalized = (trail ?? [])
    .map((entry) => normalizeShapePath(entry))
    .filter((entry, index, all) => entry === '/' || (isBrowsePath(entry) && all.indexOf(entry) === index));
  if (normalized[0] !== '/') normalized.unshift('/');
  const path = normalizeShapePath(pageSrc);
  const defaultTrail = resolveDefaultBrowseTrail(path);
  if (normalized.length <= 1) return defaultTrail;

  if (path.startsWith('/cell')) {
    const prefixMatches = defaultTrail.every((entry, index) => normalized[index] === entry);
    if (!prefixMatches || normalized.length > defaultTrail.length) return defaultTrail;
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
    return defaultTrail;
  }

  if (!normalized.includes(last)) return defaultTrail;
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
  const selected = normalizeShapePath(selectedHref);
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
  if (catalogPath === '/') return 'Countries';
  const countryLayerCatalog = /^\/(us|ca)\/(county|city|zip|state|province|territory)$/.exec(normalizeShapePath(catalogPath));
  if (countryLayerCatalog && Array.isArray(data.states)) {
    const layerLabels: Record<string, string> = {
      county: 'Counties by state',
      city: countryLayerCatalog[1] === 'ca' ? 'Census subdivisions by province or territory' : 'Cities by state',
      zip: 'ZIP codes by state',
      state: 'States',
      province: 'Provinces',
      territory: 'Territories',
    };
    return layerLabels[countryLayerCatalog[2]!] ?? 'By state';
  }
  if (typeof data.label === 'string' && data.label.trim()) return data.label;
  if (typeof data.title === 'string' && data.title.trim()) return data.title;
  const segment = catalogPath.split('/').filter(Boolean).pop();
  if (!segment) return 'Browse';
  if (segment === 'state') return 'States';
  if (segment === 'province') return 'Provinces';
  if (segment === 'territory') return 'Territories';
  if (segment === 'county') return 'Counties';
  if (segment === 'city') return 'Cities';
  if (segment === 'zip') return 'ZIP codes';
  if (segment === 'dma') return 'DMA markets';
  return segment.replace(/-/g, ' ');
}

export function parentBrowsePath(src: string): string | null {
  const path = normalizeShapePath(src);
  const stateCountyShape = /^\/(?:us|ca)\/state\/([a-z]{2})\/(\d{5})$/.exec(path);
  if (stateCountyShape?.[1]) return `/us/state/${stateCountyShape[1]}/county`;
  const countyMatch = /^\/us\/county\/(\d{5})$/.exec(path);
  if (countyMatch?.[1]) {
    const state = stateAbbrFromCountyFips(countyMatch[1]);
    return state ? `/us/state/${state}/county` : '/us/county';
  }
  const zipMatch = /^\/us\/zip\/(\d{5})$/.exec(path);
  if (zipMatch?.[1]) {
    const state = stateAbbrFromZipCode(zipMatch[1]);
    return state ? `/us/state/${state}/zip` : '/us/zip';
  }
  if (/^\/markets\/dma\/[^/]+$/.test(path)) return '/markets/dma';
  if (/^\/us\/venues\/h3\/[0-9a-f]+$/.test(path)) return '/us/venues';
  if (/^\/cell\/r\d+\/[0-9a-f]+$/.test(path)) {
    return path.replace(/\/[^/]+$/, '');
  }
  if (/^\/cell\/r\d+$/.test(path)) return '/cell';
  if (/^\/us\/state\/[a-z]{2}\/county$/.test(path)) return '/us/county';
  if (/^\/us\/state\/[a-z]{2}\/zip$/.test(path)) return '/us/zip';
  if (/^\/ca\/(?:province|territory)\/[a-z]{2}\/(?:city|cities-index)$/.test(path)) return '/ca/city';
  if (/^\/us\/state\/[a-z]{2}\/(?:city|cities-index)$/.test(path)) return '/us/city';
  const cityShapeMatch = /^\/us\/city\/([a-z]{2})\/[^/]+$/.exec(path);
  if (cityShapeMatch?.[1]) return `/us/state/${cityShapeMatch[1]}/city`;
  return null;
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
  if (typeof row.resolution === 'number') {
    return `/cell/r${row.resolution}`;
  }
  return index;
}

function rowBrowseHref(row: Record<string, unknown>): string {
  const index = String(row.index ?? '').trim();
  if (index) return indexStorageToBrowseHref(index);
  const url = String(row.url ?? '').trim();
  return indexStorageToBrowseHref(url);
}

/** State/province rows navigate to the admin page (`url`), not the child catalog (`index`). */
function adminStateBrowseHref(row: Record<string, unknown>): string {
  const url = typeof row.url === 'string' ? row.url.trim() : '';
  if (url) return normalizeShapePath(url);
  return rowBrowseHref(row);
}

function canadaAdminLayerBrowseHref(row: Record<string, unknown>, catalogPath: string): string | null {
  const code = String(row.code ?? '').toLowerCase();
  if (!code) return null;
  if (normalizeShapePath(catalogPath) !== '/ca/city') return null;
  const kind = canadaAdminDivisionKind(code);
  return `/ca/${kind}/${code}/city`;
}

/** Drill from country layer catalogs into per-state or per-province/territory child catalogs. */
function stateLayerBrowseHref(row: Record<string, unknown>, catalogPath: string): string | null {
  const code = String(row.code ?? '').toLowerCase();
  if (!code) return null;
  const normalizedCatalog = normalizeShapePath(catalogPath);
  const canadaCity = canadaAdminLayerBrowseHref(row, catalogPath);
  if (canadaCity) return canadaCity;
  const match = /^\/(us|ca)\/(county|city|zip)$/.exec(normalizedCatalog);
  if (!match) return null;
  const [, country, layer] = match;
  return `/${country}/state/${code}/${layer}`;
}

function stateBrowseHref(row: Record<string, unknown>, catalogPath: string): string {
  return stateLayerBrowseHref(row, catalogPath) ?? adminStateBrowseHref(row);
}

function stateAdminMatch(country: string, code: string, candidate: string): boolean {
  const patterns =
    country === 'ca'
      ? [
          new RegExp(`^/ca/(?:province|territory)/${code}$`),
          new RegExp(`^/ca/(?:province|territory)/${code}/(?:city|cities-index)(?:/|$)`),
          new RegExp(`^/ca/place/${code}/`),
          new RegExp(`^/ca/city/${code}/`),
        ]
      : [
          new RegExp(`^/${country}/state/${code}$`),
          new RegExp(`^/${country}/state/${code}/(?:city|cities-index|county|zip)(?:/|$)`),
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

  const linkAdmin = /^\/(us\/state|ca\/(?:province|territory))\/([a-z]{2})$/.exec(link);
  if (linkAdmin) {
    const country = linkAdmin[1]!.startsWith('us') ? 'us' : 'ca';
    const code = linkAdmin[2]!;
    if (stateAdminMatch(country, code, active)) return true;
  }

  const linkCityCatalog = /^\/(?:us\/state|ca\/(?:province|territory))\/([a-z]{2})\/(?:city|cities-index)$/.exec(link);
  if (linkCityCatalog) {
    const country = link.startsWith('/us/') ? 'us' : 'ca';
    const code = linkCityCatalog[1]!;
    if (stateAdminMatch(country, code, active)) return true;
  }

  const linkStateCountyCatalog = /^\/us\/state\/([a-z]{2})\/county$/.exec(link);
  if (linkStateCountyCatalog) {
    const code = linkStateCountyCatalog[1]!;
    const countyShape = /^\/us\/county\/(\d{5})$/.exec(active);
    if (countyShape?.[1] && stateAbbrFromCountyFips(countyShape[1]) === code) return true;
  }

  const linkStateZipCatalog = /^\/us\/state\/([a-z]{2})\/zip$/.exec(link);
  if (linkStateZipCatalog) {
    const code = linkStateZipCatalog[1]!;
    const zipShape = /^\/us\/zip\/(\d{5})$/.exec(active);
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
        label: String(row.label ?? row.id ?? href),
        path: String(row.index ?? row.url ?? ''),
        count: typeof row.placeCount === 'number' ? row.placeCount : undefined,
      });
    }
  }

  if (Array.isArray(data.entries)) {
    for (const entry of data.entries.slice(0, 200)) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      links.push({
        href: rowBrowseHref(row),
        label: String(row.name ?? row.slug ?? ''),
        path: String(row.index ?? row.url ?? ''),
      });
    }
    if (data.entries.length > 200) {
      links.push({
        href: resolveBrowseJsonPath(src),
        label: `… and ${data.entries.length - 200} more (view JSON)`,
        path: resolveBrowseJsonPath(src),
      });
    }
  }

  for (const section of ['types', 'brands'] as const) {
    const nested = data[section];
    if (!nested || typeof nested !== 'object') continue;
    const nestedEntries = (nested as Record<string, unknown>).entries;
    if (!Array.isArray(nestedEntries)) continue;
    for (const entry of nestedEntries.slice(0, 200)) {
      if (!entry || typeof entry !== 'object') continue;
      const row = entry as Record<string, unknown>;
      links.push({
        href: rowBrowseHref(row),
        label: String(row.name ?? row.slug ?? ''),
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
        label: String(row.name ?? row.code ?? '').toUpperCase(),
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
    for (const county of data.counties.slice(0, 200)) {
      if (!county || typeof county !== 'object') continue;
      const row = county as Record<string, unknown>;
      links.push({
        href: String(row.url ?? `/us/county/${row.fips ?? ''}`),
        label: String(row.name ?? row.fips ?? ''),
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
        label:
          typeof row.resolution === 'number'
            ? `r${row.resolution}`
            : String(row.index ?? href),
        path: String(row.index ?? href),
        count: typeof row.cellCount === 'number' ? row.cellCount : undefined,
      });
    }
  }

  if (Array.isArray(data.cells)) {
    for (const cell of data.cells.slice(0, 200)) {
      if (!cell || typeof cell !== 'object') continue;
      const row = cell as Record<string, unknown>;
      const href = String(row.url ?? '');
      if (!href) continue;
      links.push({
        href,
        label: String(row.id ?? href),
        path: href,
        count: typeof row.zipCount === 'number' ? row.zipCount : undefined,
      });
    }
    if (data.cells.length > 200) {
      links.push({
        href: resolveBrowseJsonPath(src),
        label: `… and ${data.cells.length - 200} more (view JSON)`,
        path: resolveBrowseJsonPath(src),
      });
    }
  }

  if (Array.isArray(data.regions)) {
    for (const region of data.regions) {
      if (!region || typeof region !== 'object') continue;
      const row = region as Record<string, unknown>;
      links.push({
        href: String(row.url ?? ''),
        label: String(row.id ?? ''),
        path: String(row.url ?? ''),
        count: typeof row.cellCount === 'number' ? row.cellCount : undefined,
      });
    }
  }

  if (Array.isArray(data.assets) && links.length === 0) {
    for (const asset of data.assets) {
      if (!asset || typeof asset !== 'object') continue;
      const row = asset as Record<string, unknown>;
      links.push({
        href: String(row.url ?? ''),
        label: String(row.name ?? row.slug ?? ''),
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
        label: String(row.label ?? row.id ?? ''),
        path: String(row.indexUrl ?? ''),
      });
    }
  }

  return links;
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

/** Carry `#map=…` camera hash across full-page browse navigations. */
export function browseHrefWithMapCamera(href: string): string {
  if (typeof window === 'undefined') return href;
  const hash = window.location.hash;
  if (!hash.startsWith('#map=')) return href;
  return `${href}${hash}`;
}

function renderBrowseColumnHead(head: HTMLElement, label: string, itemCount: number): void {
  head.replaceChildren();
  const title = document.createElement('span');
  title.className = 'browse-column-title';
  title.textContent = label;
  const count = document.createElement('span');
  count.className = 'browse-column-count';
  count.textContent = String(itemCount);
  head.appendChild(title);
  head.appendChild(count);
}

export function renderBrowseLinks(
  container: HTMLElement,
  links: BrowseLink[],
  activeHref: string | null
): void {
  container.replaceChildren();
  for (const link of links) {
    const row = document.createElement('div');
    row.className = 'browse-row';
    const href = normalizeShapePath(link.href);
    if (browseSelectionMatches(href, activeHref)) {
      row.classList.add('is-active');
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
        links.length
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
