/**
 * Browser map preview for a single county shape (/us/county/{fips}).
 */

import { configure, MapElement, parseUrlHashState } from '@doppler-group/geokit/ui/core';
import { mapTilerProviderConfig } from '@doppler-group/geokit/ui/dev-proxy/maptiler';
import {
  isStateCitiesCatalogPath,
  isSingleShapePath,
  isVenueH3AtomPath,
  resolveShapeSrc,
} from './globe-paths.js';
import {
  browseHrefWithMapCamera,
  canonicalizeBrowsePath,
  collectBrowseLinks,
  fetchBrowseDocument,
  isClientNavPath,
  normalizeBrowseTrail,
  renderBrowseColumnStack,
  renderBrowseLinks,
  resolveBrowseJsonPath,
  resolveBrowseOutlineGeometryPath,
  resolveDefaultBrowseTrail,
} from './globe-browse-panel.js';
import { setZipStateLookup } from '../../census/zip-state-lookup.js';
import {
  formatHighlightedJson,
  normalizeShapePath,
  rawJsonHref,
} from './shape-json-panel.js';
import '@globe/polygon/register';

const VIEW_LOG_PREFIX = '[globe-view]';

function isViewDebugEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return true;
  }
  try {
    if (window.localStorage.getItem('globe-view-debug') === '1') return true;
  } catch {
    // ignore storage errors
  }
  return new URLSearchParams(window.location.search).has('globeDebug');
}

function viewDebug(step: string, detail?: Record<string, unknown>): void {
  if (!isViewDebugEnabled()) return;
  if (detail) {
    console.log(VIEW_LOG_PREFIX, step, detail);
    return;
  }
  console.log(VIEW_LOG_PREFIX, step);
}

function viewWarn(step: string, detail?: unknown): void {
  console.warn(VIEW_LOG_PREFIX, step, detail ?? '');
}

function readMapCameraAngles(map: MapElement): { pitch: number; bearing: number } {
  const internal = map.getMap() as {
    getPitch?: () => number;
    getBearing?: () => number;
  } | null;
  const fromMap = {
    pitch: internal?.getPitch?.(),
    bearing: internal?.getBearing?.(),
  };
  const fromUrl = parseUrlHashState();
  return {
    pitch: Number.isFinite(fromMap.pitch) ? (fromMap.pitch as number) : (fromUrl?.pitch ?? 0),
    bearing: Number.isFinite(fromMap.bearing) ? (fromMap.bearing as number) : (fromUrl?.bearing ?? 0),
  };
}

function readMapViewport(map: MapElement): Record<string, unknown> | null {
  const internal = map.getMap() as {
    getCenter?: () => { lng: number; lat: number };
    getZoom?: () => number;
    isStyleLoaded?: () => boolean;
  } | null;
  if (!internal) return null;
  const center = internal.getCenter?.();
  return {
    center: center ? { lng: center.lng, lat: center.lat } : null,
    zoom: internal.getZoom?.(),
    styleLoaded: internal.isStyleLoaded?.(),
  };
}


type GlobeViewConfig = {
  maptilerKey?: string;
};

type MarketShape = {
  slug?: string;
  name?: string;
  geometry?: GeoJSON.Geometry;
};

function readEmbeddedConfig(): GlobeViewConfig | null {
  const el = document.getElementById('globe-view-config');
  if (!el?.textContent?.trim()) return null;
  try {
    return JSON.parse(el.textContent) as GlobeViewConfig;
  } catch {
    return null;
  }
}

function readEmbeddedShapeSrc(): string | null {
  const el = document.getElementById('globe-shape-src');
  if (!el?.textContent?.trim()) return null;
  try {
    const value = JSON.parse(el.textContent) as unknown;
    if (typeof value === 'string' && value.trim()) return value.trim();
  } catch {
    const raw = el.textContent.trim();
    if (raw.startsWith('/')) return raw;
  }
  return null;
}

function readEmbeddedBoot(): unknown | null {
  const el = document.getElementById('globe-boot');
  if (!el?.textContent?.trim()) return null;
  try {
    return JSON.parse(el.textContent) as unknown;
  } catch {
    return null;
  }
}

function resolvePageSrc(): string {
  const embedded = readEmbeddedShapeSrc();
  if (embedded) return normalizeShapePath(embedded);

  const path = normalizeShapePath(window.location.pathname);
  if (
    path === '/_view/shape.html' ||
    path === '/_view/browse.html' ||
    path === '/index.html'
  ) {
    const srcParam = new URLSearchParams(window.location.search).get('src');
    return srcParam ? normalizeShapePath(srcParam) : '/';
  }

  const shape = resolveShapeSrc({
    pathname: path,
    srcParam: null,
  });
  return shape ?? path;
}

function isRenderableShapePath(src: string): boolean {
  const path = normalizeShapePath(src);
  return isSingleShapePath(path) || isVenueH3AtomPath(path);
}

type DivisionBoundaryRef = {
  country: 'us' | 'ca';
  code: string;
  kind?: 'province' | 'territory';
};

/** Per-state county catalog (`/us/state/ca`) — boundary shard at `{path}.json`. */
function isStateCountyCatalogPath(src: string): boolean {
  return /^\/us\/state\/[a-z]{2}$/.test(normalizeShapePath(src));
}

function isAdminCitiesCatalogPath(src: string): boolean {
  const path = normalizeShapePath(src);
  if (isStateCitiesCatalogPath(path)) return true;
  return /^\/(?:country\/ca\/(?:province|territory)|ca\/(?:province|territory))\/[a-z]{2}\/city$/.test(
    path
  );
}

function resolveDivisionBoundaryFromBrowsePath(src: string): DivisionBoundaryRef | null {
  const path = normalizeShapePath(src);
  const us = /^\/(?:country\/us\/state|us\/state)\/([a-z]{2})(?:\/|$)/.exec(path);
  if (us?.[1]) return { country: 'us', code: us[1] };
  const ca = /^\/(?:country\/ca\/(province|territory)|ca\/(province|territory))\/([a-z]{2})(?:\/|$)/.exec(
    path
  );
  if (ca?.[2]) {
    return {
      country: 'ca',
      code: ca[2],
      kind: (ca[1] as 'province' | 'territory' | undefined) ?? 'province',
    };
  }
  return null;
}

async function loadAdminBoundaryOutline(
  admin: DivisionBoundaryRef
): Promise<GeoJSON.Feature[] | null> {
  const jsonPath =
    admin.country === 'us'
      ? `/us/state/${admin.code}.json`
      : `/ca/${admin.kind ?? 'province'}/${admin.code}.json`;
  try {
    const { features } = await loadShape(jsonPath);
    if (features.length > 0) {
      viewDebug('browseOutline:admin-boundary', {
        country: admin.country,
        code: admin.code,
        featureCount: features.length,
      });
      return features;
    }
  } catch (error) {
    viewWarn('browseOutline:admin-boundary-failed', { admin, error });
  }
  return null;
}


type DefaultMapView = { lat: string; lng: string; zoom: string };

const DEFAULT_MAP_VIEWS: Record<string, DefaultMapView> = {
  us: { lat: '39.8283', lng: '-98.5795', zoom: '4' },
  ca: { lat: '56.0', lng: '-96.0', zoom: '4' },
};

function resolveCountryFromBrowsePath(src: string): 'us' | 'ca' | null {
  const segments = normalizeShapePath(src).split('/').filter(Boolean);
  const first = segments[0]?.toLowerCase();
  if (first === 'us' || first === 'ca') return first;
  return null;
}

function resolveDefaultMapView(src: string): DefaultMapView {
  const fromPath = resolveCountryFromBrowsePath(src);
  if (fromPath) return DEFAULT_MAP_VIEWS[fromPath] ?? DEFAULT_MAP_VIEWS.us;

  const boot = readEmbeddedBoot();
  const country =
    boot && typeof boot === 'object' && 'defaultCountry' in boot
      ? String((boot as { defaultCountry?: string }).defaultCountry ?? 'us').toLowerCase()
      : 'us';
  return DEFAULT_MAP_VIEWS[country] ?? DEFAULT_MAP_VIEWS.us;
}

const SEGMENT_LABELS: Record<string, string> = {
  us: 'United States',
  ca: 'Canada',
  county: 'Counties',
  state: 'States',
  city: 'Cities',
  zip: 'ZIP codes',
  markets: 'Markets',
  dma: 'DMA',
  venues: 'Venues',
  h3: 'H3',
};

type CrumbItem = { href: string | null; label: string };

function shapeSegmentLabel(segment: string, index: number, segments: string[]): string {
  if (index === 0 && segment in SEGMENT_LABELS) return SEGMENT_LABELS[segment]!;
  if (index > 0 && segments[index - 1] === 'state' && segment.length === 2) {
    return segment.toUpperCase();
  }
  return SEGMENT_LABELS[segment] ?? segment;
}

function shapeBreadcrumbHref(accumulatedPath: string, _segment: string): string {
  return accumulatedPath;
}

function isUsableDisplayLabel(label: string | undefined, src: string): label is string {
  if (!label?.trim()) return false;
  if (label === src || label.startsWith('/')) return false;
  return true;
}

function shapeDisplayLabel(
  src: string,
  raw: unknown,
  features: GeoJSON.Feature[]
): string {
  const path = normalizeShapePath(src);
  const segments = path.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  const parent = segments[segments.length - 2];

  if (raw && typeof raw === 'object') {
    const market = raw as MarketShape;
    if (typeof market.name === 'string' && market.name.trim()) return market.name.trim();
    if (typeof market.slug === 'string' && market.slug.trim()) return market.slug.trim();
  }

  const props = features[0]?.properties;
  const name = props?.name;
  if (typeof name === 'string' && name.trim()) return name.trim();

  const zip = props?.zip;
  if (typeof zip === 'string' && zip.trim()) return zip.trim();

  if (parent === 'zip' && last) return last;
  if (parent === 'county' && last) return `County ${last}`;
  if (parent === 'state' && last.length === 2) return last.toUpperCase();

  return shapeSegmentLabel(last, segments.length - 1, segments);
}

function buildShapeBreadcrumbItems(src: string, displayLabel?: string): CrumbItem[] {
  const path = normalizeShapePath(src);
  const segments = path.split('/').filter(Boolean);
  const items: CrumbItem[] = [{ href: '/', label: 'globe' }];

  let acc = '';
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i]!;
    acc += `/${segment}`;
    const isLast = i === segments.length - 1;
    const segmentLabel = shapeSegmentLabel(segment, i, segments);
    items.push({
      href: isLast ? null : shapeBreadcrumbHref(acc, segment),
      label:
        isLast && isUsableDisplayLabel(displayLabel, path) ? displayLabel : segmentLabel,
    });
  }

  return items;
}

type CatalogEntry = { slug: string; url: string };
type ShapeNeighbor = { slug: string; url: string };
type ShapeNeighbors = { prev: ShapeNeighbor | null; next: ShapeNeighbor | null };

const catalogCache = new Map<string, CatalogEntry[]>();
let zipNavKeyHandler: ((event: KeyboardEvent) => void) | null = null;

type NavigateOptions = {
  pushState?: boolean;
  replaceState?: boolean;
  /** Ease the map to the next shape instead of jumping. */
  animate?: boolean;
  browseTrail?: string[] | null;
};

type ClientNavigateFn = (src: string, options?: NavigateOptions) => Promise<void>;

let clientNavigate: ClientNavigateFn | null = null;
let navigateGeneration = 0;

function resolveClientNavSrc(url: URL): string | null {
  if (url.origin !== window.location.origin) return null;
  return isClientNavPath(url.pathname) ? normalizeShapePath(url.pathname) : null;
}

type GlobeHistoryState = {
  globeSrc?: string;
  browseTrail?: string[];
};

function readHistoryState(): GlobeHistoryState | null {
  return history.state as GlobeHistoryState | null;
}

function updateBrowserUrl(src: string, options: NavigateOptions, browseTrail?: string[]): void {
  const path = src;
  const state: GlobeHistoryState = {
    globeSrc: src,
    browseTrail: browseTrail ?? readHistoryState()?.browseTrail,
  };
  if (options.replaceState) {
    history.replaceState(state, '', path);
    return;
  }
  if (options.pushState) {
    history.pushState(state, '', path);
  }
}

function shouldInterceptLinkClick(event: MouseEvent, anchor: HTMLAnchorElement): boolean {
  if (event.defaultPrevented) return false;
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (anchor.target === '_blank') return false;
  if (anchor.hasAttribute('download')) return false;
  if (anchor.id === 'json-raw-link') return false;
  if (anchor.closest('#browse-columns')) return false;

  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#')) return false;

  try {
    return resolveClientNavSrc(new URL(href, window.location.origin)) !== null;
  } catch {
    return false;
  }
}

function onAppLinkClick(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const anchor = target.closest('a');
  if (!(anchor instanceof HTMLAnchorElement)) return;
  if (!shouldInterceptLinkClick(event, anchor)) return;

  const src = resolveClientNavSrc(new URL(anchor.href, window.location.origin));
  if (!src || !clientNavigate) return;

  event.preventDefault();
  void clientNavigate(src, { pushState: true, animate: true });
}

function findCatalogIndex(entries: CatalogEntry[], slug: string): number {
  let lo = 0;
  let hi = entries.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const cmp = entries[mid]!.slug.localeCompare(slug);
    if (cmp === 0) return mid;
    if (cmp < 0) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

async function loadCatalogEntries(indexPath: string): Promise<CatalogEntry[]> {
  const cached = catalogCache.get(indexPath);
  if (cached) return cached;

  const response = await fetch(indexPath, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Failed to load catalog (${response.status})`);
  }

  const data = (await response.json()) as { entries?: CatalogEntry[] };
  const entries = Array.isArray(data.entries) ? data.entries : [];
  catalogCache.set(indexPath, entries);
  return entries;
}

function parseZipSlug(src: string): string | null {
  const match = normalizeShapePath(src).match(/^\/us\/zip\/(\d{5})$/);
  return match?.[1] ?? null;
}

async function resolveZipNeighbors(src: string): Promise<ShapeNeighbors | null> {
  const slug = parseZipSlug(src);
  if (!slug) return null;

  const entries = await loadCatalogEntries('/us/zip/index.json');
  const index = findCatalogIndex(entries, slug);
  if (index < 0) return null;

  const prev = index > 0 ? entries[index - 1] : null;
  const next = index < entries.length - 1 ? entries[index + 1] : null;
  return {
    prev: prev ? { slug: prev.slug, url: prev.url } : null,
    next: next ? { slug: next.slug, url: next.url } : null,
  };
}

function shapeNavLink(neighbor: ShapeNeighbor, direction: 'prev' | 'next'): HTMLAnchorElement {
  const link = document.createElement('a');
  link.href = browseHrefWithMapCamera(neighbor.url);
  link.textContent = direction === 'prev' ? `← ${neighbor.slug}` : `${neighbor.slug} →`;
  link.rel = 'prev';
  if (direction === 'next') link.rel = 'next';
  return link;
}

function renderShapeNav(neighbors: ShapeNeighbors | null): void {
  const nav = document.getElementById('shape-nav');
  if (!nav) return;

  nav.replaceChildren();
  if (!neighbors?.prev && !neighbors?.next) {
    nav.hidden = true;
    return;
  }

  nav.hidden = false;
  if (neighbors.prev) nav.appendChild(shapeNavLink(neighbors.prev, 'prev'));
  if (neighbors.next) nav.appendChild(shapeNavLink(neighbors.next, 'next'));
}

function bindZipKeyboardNav(neighbors: ShapeNeighbors | null): void {
  if (zipNavKeyHandler) {
    document.removeEventListener('keydown', zipNavKeyHandler);
    zipNavKeyHandler = null;
  }
  if (!neighbors) return;

  zipNavKeyHandler = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement
    ) {
      return;
    }

    if (event.key === 'ArrowLeft' && neighbors.prev) {
      event.preventDefault();
      if (clientNavigate && isClientNavPath(neighbors.prev.url)) {
        void clientNavigate(neighbors.prev.url, { pushState: true, animate: true });
      } else {
        window.location.assign(browseHrefWithMapCamera(neighbors.prev.url));
      }
    } else if (event.key === 'ArrowRight' && neighbors.next) {
      event.preventDefault();
      if (clientNavigate && isClientNavPath(neighbors.next.url)) {
        void clientNavigate(neighbors.next.url, { pushState: true, animate: true });
      } else {
        window.location.assign(browseHrefWithMapCamera(neighbors.next.url));
      }
    }
  };

  document.addEventListener('keydown', zipNavKeyHandler);
}

async function renderZipNeighbors(src: string): Promise<void> {
  try {
    const neighbors = await resolveZipNeighbors(src);
    renderShapeNav(neighbors);
    bindZipKeyboardNav(neighbors);
  } catch (error) {
    console.warn('[globe-cdn-view] zip neighbors unavailable', error);
    renderShapeNav(null);
    bindZipKeyboardNav(null);
  }
}

function renderShapeBreadcrumb(_src: string, _leafLabel?: string): void {
  const crumb = document.getElementById('crumb');
  if (crumb) crumb.replaceChildren();
}

function toFeatures(raw: unknown): GeoJSON.Feature[] {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Shape response is not JSON');
  }

  const value = raw as Record<string, unknown>;
  if (value.type === 'FeatureCollection' && Array.isArray(value.features)) {
    return value.features.filter(
      (feature): feature is GeoJSON.Feature =>
        !!feature && typeof feature === 'object' && (feature as GeoJSON.Feature).type === 'Feature'
    );
  }

  if (value.type === 'Feature') {
    return [value as GeoJSON.Feature];
  }

  if (value.geometry && typeof value.geometry === 'object') {
    const market = value as MarketShape;
    return [
      {
        type: 'Feature',
        geometry: market.geometry as GeoJSON.Geometry,
        properties: {
          slug: market.slug,
          name: market.name,
        },
      },
    ];
  }

  if (value.type && value.coordinates) {
    return [
      {
        type: 'Feature',
        geometry: value as GeoJSON.Geometry,
        properties: {},
      },
    ];
  }

  throw new Error('Unsupported shape JSON format');
}

function featureBounds(feature: GeoJSON.Feature): [number, number, number, number] | null {
  const geometry = feature.geometry;
  if (!geometry) return null;

  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const visit = (position: GeoJSON.Position) => {
    const [lng, lat] = position;
    if (typeof lng !== 'number' || typeof lat !== 'number') return;
    minLng = Math.min(minLng, lng);
    minLat = Math.min(minLat, lat);
    maxLng = Math.max(maxLng, lng);
    maxLat = Math.max(maxLat, lat);
  };

  const walkCoords = (coords: unknown): void => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number') {
      visit(coords as GeoJSON.Position);
      return;
    }
    for (const part of coords) walkCoords(part);
  };

  walkCoords((geometry as GeoJSON.Geometry).coordinates as unknown);
  if (!Number.isFinite(minLng)) return null;
  return [minLng, minLat, maxLng, maxLat];
}

function mergeBounds(features: GeoJSON.Feature[]): [number, number, number, number] | null {
  let merged: [number, number, number, number] | null = null;
  for (const feature of features) {
    const next = featureBounds(feature);
    if (!next) continue;
    if (!merged) {
      merged = next;
      continue;
    }
    merged = [
      Math.min(merged[0], next[0]),
      Math.min(merged[1], next[1]),
      Math.max(merged[2], next[2]),
      Math.max(merged[3], next[3]),
    ];
  }
  return merged;
}

async function loadConfig(): Promise<GlobeViewConfig> {
  const embedded = readEmbeddedConfig();
  if (embedded?.maptilerKey?.trim()) return embedded;

  try {
    const response = await fetch('/_view/config.json');
    if (!response.ok) return {};
    return (await response.json()) as GlobeViewConfig;
  } catch {
    return {};
  }
}

function jsonPanelEl(): HTMLElement | null {
  return document.getElementById('json-code');
}

function setJsonPanelRawLink(src: string): void {
  const rawLink = document.getElementById('json-raw-link');
  if (rawLink instanceof HTMLAnchorElement) {
    rawLink.href = rawJsonHref(src);
  }
}

function setJsonPanelLoading(src: string): void {
  setJsonPanelRawLink(src);
  const panel = jsonPanelEl();
  if (panel) {
    panel.textContent = 'Loading…';
  }
}

function renderJsonPanel(src: string, raw: unknown): void {
  setJsonPanelRawLink(src);
  const panel = jsonPanelEl();
  if (!panel) return;
  panel.innerHTML = formatHighlightedJson(raw);
}

function renderJsonPanelError(message: string): void {
  const panel = jsonPanelEl();
  if (!panel) return;
  panel.textContent = message;
}

async function loadShape(src: string): Promise<{
  features: GeoJSON.Feature[];
  label: string;
  raw: unknown;
}> {
  const jsonPath = rawJsonHref(src);
  viewDebug('loadShape:start', { src, jsonPath });
  const response = await fetch(new URL(jsonPath, window.location.origin).toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    viewWarn('loadShape:http-error', { jsonPath, status: response.status });
    throw new Error(`Failed to load shape (${response.status})`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  let raw: unknown;
  try {
    raw = (await response.json()) as unknown;
  } catch {
    throw new Error(`Expected GeoJSON from ${jsonPath}, got ${contentType || 'unknown'}`);
  }
  const features = toFeatures(raw);
  if (features.length === 0) {
    throw new Error('Shape has no features');
  }

  const label = shapeDisplayLabel(src, raw, features);
  viewDebug('loadShape:ok', {
    src,
    jsonPath,
    contentType,
    featureCount: features.length,
    geometryTypes: [...new Set(features.map((f) => f.geometry?.type).filter(Boolean))],
  });

  return { features, label, raw };
}

function setStatus(message: string | null, isError = false): void {
  const title = document.getElementById('title');
  if (!title) return;
  title.hidden = message == null;
  if (message == null) return;

  const status = title.querySelector('.view-status');
  if (status) {
    status.textContent = message;
  } else {
    title.textContent = message;
  }
  title.classList.toggle('error', isError);
}

const MAP_BOOT_TIMEOUT_MS = 20_000;
const MAP_STYLE_GRACE_MS = 5_000;

/** Style-only readiness — tiles may still be loading while the basemap style is valid. */
function isMapStyleReady(map: MapElement): boolean {
  const internal = map.getMap();
  if (!internal) return false;
  const m = internal as { isStyleLoaded?: () => boolean; getStyle?: () => unknown };
  if (typeof m.isStyleLoaded === 'function' && !m.isStyleLoaded()) return false;
  if (typeof m.getStyle === 'function') {
    const style = m.getStyle();
    if (!style || typeof style !== 'object') return false;
  }
  return true;
}

async function delay(ms: number): Promise<void> {
  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

const MAP_IDLE_TIMEOUT_MS = 3_000;

async function waitForInternalMapLoad(map: MapElement): Promise<void> {
  const internal = map.getMap() as {
    loaded?: () => boolean;
    isStyleLoaded?: () => boolean;
    once?: (event: string, handler: () => void) => void;
  } | null;
  if (!internal) return;

  if (internal.isStyleLoaded?.() && internal.loaded?.()) return;

  await new Promise<void>((resolve) => {
    const done = () => resolve();
    internal.once?.('idle', done);
    internal.once?.('load', done);
    window.setTimeout(done, MAP_IDLE_TIMEOUT_MS);
  });
}

async function waitForMapBoot(map: MapElement, container: HTMLElement): Promise<void> {
  viewDebug('mapBoot:start');
  await waitForElementSize(container);

  if (map.getMap()) {
    viewDebug('mapBoot:already-ready');
  } else {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        reject(new Error('Map failed to initialize before layers could be added'));
      }, MAP_BOOT_TIMEOUT_MS);
      map.addEventListener(
        'gk-map-ready',
        () => {
          window.clearTimeout(timeout);
          resolve();
        },
        { once: true }
      );
    });
  }

  await map.whenStyleReady(MAP_BOOT_TIMEOUT_MS);
  await waitForInternalMapLoad(map);

  const deadline = Date.now() + MAP_STYLE_GRACE_MS;
  while (Date.now() < deadline) {
    if (isMapStyleReady(map)) {
      disableMapWorldCopies(map);
      viewDebug('mapBoot:ready', { viewport: readMapViewport(map) });
      return;
    }
    await delay(250);
  }
  disableMapWorldCopies(map);
  viewWarn('mapBoot:style-not-ready', {
    viewport: readMapViewport(map),
    styleReady: isMapStyleReady(map),
  });
}

async function waitForElementSize(element: HTMLElement, timeoutMs = 8000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const { width, height } = element.getBoundingClientRect();
    if (width > 0 && height > 0) return;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  }
  throw new Error('Map container never received layout height');
}

const SHAPE_LAYER_SOURCE_ID = 'globe-shape';

type DrawFeaturesOptions = {
  animate?: boolean;
};

const MAP_TRANSITION_MS_NEAR = 650;
const MAP_TRANSITION_MS_LOCAL = 850;
const MAP_TRANSITION_MS_REGION = 1050;
const MAP_TRANSITION_MS_COUNTRY = 1400;

function resolveMapTransitionMs(
  map: MapElement,
  bounds: [number, number, number, number]
): number {
  const internal = map.getMap() as { getCenter?: () => { lng: number; lat: number } } | null;
  const from = internal?.getCenter?.();
  const toLng = (bounds[0] + bounds[2]) / 2;
  const toLat = (bounds[1] + bounds[3]) / 2;
  if (!from) return MAP_TRANSITION_MS_LOCAL;

  const dx = Math.abs(from.lng - toLng);
  const dy = Math.abs(from.lat - toLat);
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > 25) return MAP_TRANSITION_MS_COUNTRY;
  if (dist > 5) return MAP_TRANSITION_MS_REGION;
  if (dist > 1) return MAP_TRANSITION_MS_LOCAL;
  return MAP_TRANSITION_MS_NEAR;
}


type ShapeLayerStyle = {
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWidth: number;
};

function addShapeSourceLayers(
  map: MapElement,
  features: GeoJSON.Feature[],
  style: ShapeLayerStyle
): void {
  const collection: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features,
  };

  const fillOk = map.upsertSourceLayer(
    SHAPE_LAYER_SOURCE_ID,
    `${SHAPE_LAYER_SOURCE_ID}-fill`,
    collection,
    {
      type: 'fill',
      paint: {
        'fill-color': style.fillColor,
        'fill-opacity': style.fillOpacity,
      },
    }
  );
  if (!fillOk) {
    throw new Error('Failed to add shape fill layer');
  }

  map.upsertSourceLayer(SHAPE_LAYER_SOURCE_ID, `${SHAPE_LAYER_SOURCE_ID}-line`, collection, {
    type: 'line',
    paint: {
      'line-color': style.strokeColor,
      'line-width': style.strokeWidth,
    },
  });
}

async function tryLoadBrowseCatalog(catalogPath: string): Promise<Record<string, unknown>> {
  if (catalogPath === '/') {
    const boot = readEmbeddedBoot();
    if (boot && typeof boot === 'object') {
      return boot as Record<string, unknown>;
    }
  }
  try {
    return await fetchBrowseDocument(catalogPath);
  } catch (error) {
    viewWarn('browseCatalog:fetch-failed', { catalogPath, error });
    return {};
  }
}

async function loadBrowsePanelDocument(browsePath: string): Promise<Record<string, unknown>> {
  return tryLoadBrowseCatalog(browsePath);
}

async function renderBrowsePanel(pageSrc: string, browseTrail?: string[] | null): Promise<void> {
  const columnsHost = document.getElementById('browse-columns');
  const pagePath = normalizeShapePath(pageSrc);
  const legacyHost = document.getElementById('browse-links');

  if (!columnsHost) {
    if (!legacyHost) return;
    try {
      const data = await loadBrowsePanelDocument(pagePath);
      renderBrowseLinks(legacyHost, collectBrowseLinks(data, pagePath), null);
    } catch (error) {
      legacyHost.textContent = error instanceof Error ? error.message : String(error);
    }
    return;
  }

  try {
    const result = await renderBrowseColumnStack(columnsHost, {
      pageSrc,
      trail: browseTrail,
      loadDocument: loadBrowsePanelDocument,
      onSelect: (selectedHref, _columnIndex, nextTrail) => {
        if (!clientNavigate) return;
        void clientNavigate(selectedHref, {
          pushState: true,
          animate: true,
          browseTrail: nextTrail,
        });
      },
    });
    updateBrowserUrl(pagePath, { replaceState: true }, result.trail);
  } catch (error) {
    columnsHost.textContent = error instanceof Error ? error.message : String(error);
  }
}

async function loadCatalogJsonPanel(pageSrc: string): Promise<void> {
  const browsePath = normalizeShapePath(pageSrc);
  const jsonPath = resolveBrowseJsonPath(browsePath);
  setJsonPanelLoading(jsonPath);
  try {
    const data = await tryLoadBrowseCatalog(browsePath);
    if (Object.keys(data).length === 0 && browsePath !== '/') {
      throw new Error(`Browse catalog unavailable (${jsonPath})`);
    }
    renderJsonPanel(jsonPath, data);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    renderJsonPanelError(message);
  }
}


async function loadBrowseOutlineFeatures(pageSrc: string): Promise<GeoJSON.Feature[] | null> {
  const catalogPath = normalizeShapePath(pageSrc);
  viewDebug('browseOutline:start', { pageSrc, catalogPath });

  if (isStateCountyCatalogPath(catalogPath) || isAdminCitiesCatalogPath(catalogPath)) {
    const admin = resolveDivisionBoundaryFromBrowsePath(catalogPath);
    if (admin) {
      const boundary = await loadAdminBoundaryOutline(admin);
      if (boundary) return boundary;
    }
  }

  const data = await tryLoadBrowseCatalog(catalogPath);
  const geometryPath = resolveBrowseOutlineGeometryPath(catalogPath, data);
  if (!geometryPath) {
    viewWarn('browseOutline:no-geometry', { catalogPath, keys: Object.keys(data) });
    const admin = resolveDivisionBoundaryFromBrowsePath(catalogPath);
    return admin ? loadAdminBoundaryOutline(admin) : null;
  }

  try {
    const { features } = await loadShape(geometryPath);
    viewDebug('browseOutline:ok', { geometryPath, featureCount: features.length });
    return features.length > 0 ? features : null;
  } catch (error) {
    const admin = resolveDivisionBoundaryFromBrowsePath(catalogPath);
    if (!admin) {
      viewWarn('browseOutline:failed', { geometryPath, error });
      return null;
    }
    viewWarn('browseOutline:geometry-fallback', { geometryPath, admin, error });
    return loadAdminBoundaryOutline(admin);
  }
}


function disableMapWorldCopies(map: MapElement): void {
  const internal = map.getMap() as { setRenderWorldCopies?: (value: boolean) => void } | null;
  internal?.setRenderWorldCopies?.(false);
}

async function waitForMapIdle(map: MapElement, timeoutMs = 15_000): Promise<void> {
  const internal = map.getMap() as {
    loaded?: () => boolean;
    isStyleLoaded?: () => boolean;
    once?: (event: string, handler: () => void) => void;
  } | null;
  if (!internal) return;

  if (internal.isStyleLoaded?.() && internal.loaded?.()) {
    return;
  }

  await new Promise<void>((resolve) => {
    const timeout = window.setTimeout(resolve, timeoutMs);
    const done = () => {
      window.clearTimeout(timeout);
      resolve();
    };
    internal.once?.('idle', done);
    internal.once?.('load', done);
  });
}

function hasShapeLayers(map: MapElement): boolean {
  const internal = map.getMap() as { getStyle?: () => { layers?: { id: string }[] } } | null;
  const layers = internal?.getStyle?.().layers ?? [];
  return layers.some((layer) => layer.id.startsWith(`${SHAPE_LAYER_SOURCE_ID}-`));
}

async function drawFeaturesOnMap(
  map: MapElement,
  features: GeoJSON.Feature[],
  options: DrawFeaturesOptions = {}
): Promise<void> {
  viewDebug('draw:start', {
    featureCount: features.length,
    viewportBefore: readMapViewport(map),
    styleReady: isMapStyleReady(map),
  });
  const allPoints = features.every((feature) => feature.geometry?.type === 'Point');
  const isLargeCollection = features.length > 50;
  const layerStyle: ShapeLayerStyle = {
    fillColor: '#3b82f6',
    fillOpacity: isLargeCollection ? 0.2 : 0.28,
    strokeColor: '#1d4ed8',
    strokeWidth: 2,
  };

  if (allPoints) {
    map.addFeaturesFromGeoJSON(
      { type: 'FeatureCollection', features },
      { points: { color: '#2563eb', size: 10, opacity: 0.9 } }
    );
  } else {
    addShapeSourceLayers(map, features, layerStyle);
  }

  const bounds = mergeBounds(features);
  if (!bounds) {
    viewWarn('draw:no-bounds', { featureCount: features.length });
    return;
  }
  const { pitch, bearing } = readMapCameraAngles(map);
  const duration = options.animate ? resolveMapTransitionMs(map, bounds) : 0;
  viewDebug('draw:setBounds', { bounds, allPoints, isLargeCollection, pitch, bearing, duration });
  await map.setBounds(bounds, {
    padding: 48,
    maxZoom: allPoints ? 14 : isLargeCollection ? 8 : 12,
    pitch,
    bearing,
    duration,
  });
  viewDebug('draw:done', { viewportAfter: readMapViewport(map) });
}

async function drawFeaturesWhenMapReady(
  map: MapElement,
  features: GeoJSON.Feature[],
  options: DrawFeaturesOptions = {}
): Promise<void> {
  await waitForMapIdle(map);
  disableMapWorldCopies(map);
  await drawFeaturesOnMap(map, features, options);
  if (hasShapeLayers(map)) return;

  viewWarn('draw:retry-after-idle', { featureCount: features.length });
  await waitForMapIdle(map);
  disableMapWorldCopies(map);
  await drawFeaturesOnMap(map, features, options);
}

function isNavigateStale(generation: number): boolean {
  return generation !== navigateGeneration;
}

async function navigateTo(
  map: MapElement,
  src: string,
  options: NavigateOptions = {}
): Promise<void> {
  const normalized = canonicalizeBrowsePath(src);
  const generation = ++navigateGeneration;

  if (options.pushState || options.replaceState) {
    updateBrowserUrl(normalized, options, options.browseTrail ?? readHistoryState()?.browseTrail);
  }

  const animate = options.animate ?? false;

  viewDebug('navigate:start', {
    src: normalized,
    pushState: options.pushState ?? false,
    replaceState: options.replaceState ?? false,
    animate,
  });

  renderShapeBreadcrumb(normalized);
  void renderBrowsePanel(normalized, options.browseTrail ?? readHistoryState()?.browseTrail);

  try {
    if (isRenderableShapePath(normalized)) {
      setJsonPanelLoading(normalized);
      setStatus('Loading…');

      const { features, label, raw } = await loadShape(normalized);
      if (isNavigateStale(generation)) return;

      renderJsonPanel(normalized, raw);
      renderShapeBreadcrumb(normalized, label);
      await renderZipNeighbors(normalized);
      if (isNavigateStale(generation)) return;

      await drawFeaturesWhenMapReady(map, features, { animate });
      if (isNavigateStale(generation)) return;

      setStatus(null);
      viewDebug('navigate:shape-complete', {
        src: normalized,
        viewport: readMapViewport(map),
      });
      return;
    }

    renderShapeNav(null);
    bindZipKeyboardNav(null);
    await loadCatalogJsonPanel(normalized);
    if (isNavigateStale(generation)) return;

    const outlineFeatures = await loadBrowseOutlineFeatures(normalized);
    if (isNavigateStale(generation)) return;

    viewDebug('navigate:browse-loaded', {
      src: normalized,
      outlineFeatureCount: outlineFeatures?.length ?? 0,
    });

    if (outlineFeatures?.length) {
      await drawFeaturesWhenMapReady(map, outlineFeatures, { animate });
    } else {
      viewWarn('navigate:skip-draw', { src: normalized, reason: 'no outline features' });
    }

    if (isNavigateStale(generation)) return;
    setStatus(null);
    viewDebug('navigate:browse-complete', { viewport: readMapViewport(map) });
  } catch (error) {
    if (isNavigateStale(generation)) return;
    const message = error instanceof Error ? error.message : String(error);
    setStatus(message, true);
    renderJsonPanelError(message);
    viewWarn('navigate:error', { src: normalized, message });
  }
}

function setupClientNavigation(map: MapElement, initialSrc: string): void {
  const normalizedInitial = canonicalizeBrowsePath(initialSrc);

  clientNavigate = (src, options) => navigateTo(map, src, options ?? {});

  history.replaceState(
    {
      globeSrc: normalizedInitial,
      browseTrail: resolveDefaultBrowseTrail(normalizedInitial),
    },
    '',
    normalizedInitial + window.location.hash
  );

  window.addEventListener('popstate', () => {
    const fromState = readHistoryState();
    const src =
      typeof fromState?.globeSrc === 'string'
        ? fromState.globeSrc
        : resolvePageSrc();
    void navigateTo(map, src, {
      animate: true,
      browseTrail: fromState?.browseTrail ?? resolveDefaultBrowseTrail(src),
    });
  });

  document.getElementById('app')?.addEventListener('click', onAppLinkClick);
}

async function loadZipStateLookup(): Promise<void> {
  try {
    const response = await fetch('/us/indexes/zip-state.json');
    if (!response.ok) return;
    const map = (await response.json()) as Record<string, string>;
    if (map && typeof map === 'object') setZipStateLookup(map);
  } catch {
    /* optional lookup for ZIP parent browse */
  }
}

async function main(): Promise<void> {
  const src = resolvePageSrc();
  viewDebug('boot', {
    src,
    href: window.location.href,
    renderable: isRenderableShapePath(src),
    debug: isViewDebugEnabled(),
  });

  const config = await loadConfig();
  await loadZipStateLookup();
  if (!config.maptilerKey?.trim()) {
    throw new Error(
      'MapTiler API key missing — set MAPTILER_KEY on the Vercel globe project, add it to packages/geokit/.env and re-run yarn dist for local static preview, or use yarn --cwd .. dev'
    );
  }
  configure({
    maptiler: mapTilerProviderConfig(config.maptilerKey, { enabled: true }),
  });

  const mapView = resolveDefaultMapView(src);
  viewDebug('map:create', { mapView, src });
  const urlCamera = parseUrlHashState();
  const map = MapElement.create({
    provider: 'maptiler',
    apiKey: config.maptilerKey,
    mapStyle: 'streets',
    lat: urlCamera?.lat ?? mapView.lat,
    lng: urlCamera?.lng ?? mapView.lng,
    zoom: urlCamera?.zoom ?? mapView.zoom,
    pitch: urlCamera?.pitch,
    bearing: urlCamera?.bearing,
    attributes: { 'sync-url': '' },
  });
  map.id = 'map';

  const container = document.getElementById('map-host');
  if (!container) throw new Error('Missing #map-host');
  container.replaceChildren(map);

  await waitForMapBoot(map, container);
  setupClientNavigation(map, src);
  await navigateTo(map, src);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  viewWarn('fatal', { message, error });
  setStatus(message, true);
  renderJsonPanelError(message);
  console.error(VIEW_LOG_PREFIX, error);
});
