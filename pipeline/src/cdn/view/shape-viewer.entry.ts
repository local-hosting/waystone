/**
 * Browser map preview for a single county shape (/us/county/{fips}).
 */

import { configure, MapElement } from '@corio-platforms/geokit/ui/core';
import { mapTilerProviderConfig } from '@corio-platforms/geokit/ui/dev-proxy/maptiler';
import {
  isGlobeCdnSingleShapePath,
  isGlobeCdnVenueH3AtomPath,
  resolveGlobeCdnShapeSrc,
} from '@corio-platforms/globe-static/edge';
import {
  collectBrowseLinks,
  fetchBrowseDocument,
  parentBrowsePath,
  renderBrowseLinks,
  resolveBrowseJsonPath,
} from './globe-browse-panel.js';
import {
  formatHighlightedJson,
  normalizeShapePath,
  rawJsonHref,
} from './shape-json-panel.js';
import '@globe/polygon/register';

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

  const shape = resolveGlobeCdnShapeSrc({
    pathname: path,
    srcParam: null,
  });
  return shape ?? path;
}

function isRenderableShapePath(src: string): boolean {
  const path = normalizeShapePath(src);
  return isGlobeCdnSingleShapePath(path) || isGlobeCdnVenueH3AtomPath(path);
}


const SEGMENT_LABELS: Record<string, string> = {
  us: 'United States',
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
  link.href = neighbor.url;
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
      window.location.assign(neighbors.prev.url);
    } else if (event.key === 'ArrowRight' && neighbors.next) {
      event.preventDefault();
      window.location.assign(neighbors.next.url);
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

function renderShapeBreadcrumb(src: string, leafLabel?: string): void {
  const crumb = document.getElementById('crumb');
  if (!crumb) return;

  crumb.replaceChildren();
  for (const [index, item] of buildShapeBreadcrumbItems(src, leafLabel).entries()) {
    if (index > 0) {
      const sep = document.createElement('span');
      sep.className = 'crumb-sep';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '/';
      crumb.appendChild(sep);
    }

    if (item.href) {
      const link = document.createElement('a');
      link.href = item.href;
      link.textContent = item.label;
      crumb.appendChild(link);
      continue;
    }

    const current = document.createElement('span');
    current.textContent = item.label;
    current.setAttribute('aria-current', 'page');
    crumb.appendChild(current);
  }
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
  const response = await fetch(new URL(jsonPath, window.location.origin).toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Failed to load shape (${response.status})`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Expected GeoJSON from ${jsonPath}, got ${contentType || 'unknown'}`);
  }

  const raw = (await response.json()) as unknown;
  const features = toFeatures(raw);
  if (features.length === 0) {
    throw new Error('Shape has no features');
  }

  const label = shapeDisplayLabel(src, raw, features);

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

async function waitForInternalMapLoad(map: MapElement): Promise<void> {
  const internal = map.getMap() as {
    loaded?: () => boolean;
    once?: (event: string, handler: () => void) => void;
    onLoadAsync?: () => Promise<unknown>;
  } | null;
  if (!internal) return;

  if (typeof internal.onLoadAsync === 'function') {
    await internal.onLoadAsync();
    return;
  }

  if (typeof internal.loaded === 'function' && internal.loaded()) return;

  await new Promise<void>((resolve) => {
    const done = () => resolve();
    internal.once?.('load', done);
    window.setTimeout(done, MAP_BOOT_TIMEOUT_MS);
  });
}

async function waitForMapBoot(map: MapElement, container: HTMLElement): Promise<void> {
  await waitForElementSize(container);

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

  await map.whenStyleReady(MAP_BOOT_TIMEOUT_MS);
  await waitForInternalMapLoad(map);

  const deadline = Date.now() + MAP_STYLE_GRACE_MS;
  while (Date.now() < deadline) {
    if (isMapStyleReady(map)) return;
    await delay(250);
  }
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

const SHAPE_LAYER_SOURCE_ID = 'globe-cdn-shape';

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

async function renderBrowsePanel(pageSrc: string): Promise<void> {
  const browsePath = parentBrowsePath(pageSrc) ?? pageSrc;
  const linksHost = document.getElementById('browse-links');
  const meta = document.getElementById('browse-meta');
  if (!linksHost) return;

  try {
    let data: Record<string, unknown>;
    if (browsePath === '/') {
      const boot = readEmbeddedBoot();
      data =
        boot && typeof boot === 'object'
          ? (boot as Record<string, unknown>)
          : await fetchBrowseDocument('/');
    } else {
      data = await fetchBrowseDocument(browsePath);
    }
    const links = collectBrowseLinks(data, browsePath);
    renderBrowseLinks(
      linksHost,
      links,
      isRenderableShapePath(pageSrc) ? pageSrc : null
    );
    if (meta) {
      const count =
        data.count ??
        data.cellCount ??
        (Array.isArray(data.entries) ? data.entries.length : null) ??
        links.length;
      meta.textContent = [browsePath, count != null ? `${count} entries` : null]
        .filter(Boolean)
        .join('  ');
    }
  } catch (error) {
    linksHost.textContent = error instanceof Error ? error.message : String(error);
  }
}

async function loadCatalogJsonPanel(pageSrc: string): Promise<void> {
  const browsePath = parentBrowsePath(pageSrc) ?? pageSrc;
  const jsonPath = resolveBrowseJsonPath(browsePath);
  setJsonPanelLoading(jsonPath);
  try {
    let data: Record<string, unknown>;
    if (browsePath === '/') {
      const boot = readEmbeddedBoot();
      data =
        boot && typeof boot === 'object'
          ? (boot as Record<string, unknown>)
          : await fetchBrowseDocument('/');
    } else {
      data = await fetchBrowseDocument(browsePath);
    }
    renderJsonPanel(jsonPath, data);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    renderJsonPanelError(message);
  }
}

async function drawFeaturesOnMap(
  map: MapElement,
  features: GeoJSON.Feature[]
): Promise<void> {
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
  if (bounds) {
    await map.setBounds(bounds, {
      padding: 48,
      maxZoom: allPoints ? 14 : isLargeCollection ? 8 : 12,
    });
  }
}

async function main(): Promise<void> {
  const src = resolvePageSrc();
  renderShapeBreadcrumb(src);
  void renderBrowsePanel(src);

  const config = await loadConfig();
  if (!config.maptilerKey?.trim()) {
    throw new Error(
      'MapTiler API key missing — set MAPTILER_KEY on the Vercel globe project, add it to packages/geokit/.env and re-run yarn cdn:export for local static preview, or use yarn workspace @corio-platforms/globe-static dev'
    );
  }
  configure({
    maptiler: mapTilerProviderConfig(config.maptilerKey, { enabled: true }),
  });

  const map = MapElement.create({
    provider: 'maptiler',
    apiKey: config.maptilerKey,
    mapStyle: 'streets',
    lat: '39.8283',
    lng: '-98.5795',
    zoom: '4',
  });
  map.id = 'map';

  const container = document.getElementById('map-host');
  if (!container) throw new Error('Missing #map-host');
  container.replaceChildren(map);

  if (isRenderableShapePath(src)) {
    setJsonPanelLoading(src);
    void renderZipNeighbors(src);

    const shapePromise = loadShape(src).then(
      ({ features, label, raw }) => {
        renderJsonPanel(src, raw);
        renderShapeBreadcrumb(src, label);
        return { features, label, raw };
      },
      (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        renderJsonPanelError(message);
        throw error;
      }
    );

    const [{ features }] = await Promise.all([shapePromise, waitForMapBoot(map, container)]);
    await renderZipNeighbors(src);
    setStatus(null);

    if (!isMapStyleReady(map)) {
      const host = window.location.origin;
      throw new Error(
        `Map style failed to load on ${host} — add ${host} to the MapTiler key referrer allowlist, confirm MAPTILER_KEY on the Vercel globe project, and check for blocked requests to api.maptiler.com (ad blockers)`
      );
    }

    await drawFeaturesOnMap(map, features);
    return;
  }

  await Promise.all([waitForMapBoot(map, container), loadCatalogJsonPanel(src)]);
  setStatus(null);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  setStatus(message, true);
  renderJsonPanelError(message);
  console.error('[globe-cdn-view]', error);
});
