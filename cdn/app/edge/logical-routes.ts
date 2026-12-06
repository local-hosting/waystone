/**
 * Strict key/value Globe CDN routes — alternating `key/value` segments.
 *
 * Country is the first pair: `/country/us/...`
 * City geometry: `/country/us/state/ar/city/alexander` (layer `city`, not type `place`).
 * On-disk shard: `/country/us/state/ar/city/alexander` (see resolveGlobeLogicalStoragePath).
 */

import { canadaDivisionKind } from '../layers/canada-provinces.js';
import {
  admin1ShardSegmentsForCountry,
  isGlobeCountry,
  type GlobeCountry,
} from '../../src/types/country-taxonomy.js';
import { normalizeShapesCdnPathname, resolveLegacyGeohashPath } from './edge-routes.js';

export type GlobeCountryCode = GlobeCountry;
export type GlobeDivisionKind = 'state' | 'province' | 'territory' | 'nation' | 'prefecture';
export type GlobeLayerKind = 'city' | 'county' | 'zip';
export type GlobeNationalLayerKind = GlobeLayerKind | GlobeDivisionKind;

export type GlobeKvPair = { key: string; value: string };

export type GlobeLogicalRoute =
  | { kind: 'root' }
  | { kind: 'country'; country: GlobeCountryCode }
  | {
      kind: 'layer-catalog';
      country: GlobeCountryCode;
      layer: GlobeNationalLayerKind;
    }
  | {
      kind: 'division';
      country: GlobeCountryCode;
      divisionKind: GlobeDivisionKind;
      divisionCode: string;
    }
  | {
      kind: 'division-layer-catalog';
      country: GlobeCountryCode;
      divisionKind: GlobeDivisionKind;
      divisionCode: string;
      layer: GlobeLayerKind;
    }
  | {
      kind: 'division-layer-shape';
      country: GlobeCountryCode;
      divisionKind: GlobeDivisionKind;
      divisionCode: string;
      layer: GlobeLayerKind;
      slug: string;
    }
  | {
      kind: 'layer-shape';
      country: GlobeCountryCode;
      layer: 'county' | 'zip';
      id: string;
    };

const DIVISION_LAYER_KEYS: GlobeLayerKind[] = ['city', 'county', 'zip'];
const NATIONAL_LAYER_KEYS = new Set<string>([
  'city',
  'county',
  'zip',
  'state',
  'province',
  'territory',
  'nation',
  'prefecture',
]);

/** Build a canonical KV path from alternating key/value segments. */
export function buildGlobeKvPath(...segments: string[]): string {
  const parts = segments.filter((segment) => segment.length > 0);
  if (parts.length === 0) return '/';
  return `/${parts.join('/')}`;
}

export function splitGlobeKvPairs(pathname: string): GlobeKvPair[] | null {
  const segments = normalizeShapesCdnPathname(pathname).split('/').filter(Boolean);
  if (segments.length === 0) return [];
  if (segments.length % 2 !== 0) return null;
  const pairs: GlobeKvPair[] = [];
  for (let i = 0; i < segments.length; i += 2) {
    pairs.push({ key: segments[i]!, value: segments[i + 1]! });
  }
  return pairs;
}

function isDivisionKind(country: GlobeCountryCode, key: string): boolean {
  return admin1ShardSegmentsForCountry(country).includes(key as GlobeDivisionKind);
}

function isCatalogIndexValue(value: string): boolean {
  return value.toLowerCase().replace(/\.json$/, '') === 'index';
}

function legacyAdminDivisionKind(country: GlobeCountryCode, divisionCode: string): GlobeDivisionKind {
  if (country === 'us') return 'state';
  if (country === 'gb') return 'nation';
  if (country === 'jp') return 'prefecture';
  return canadaDivisionKind(divisionCode);
}

/** Normalize legacy `/us/...` paths into KV segment lists starting with `country`. */
export function normalizeGlobeKvSegments(pathname: string): string[] | null {
  const path = normalizeShapesCdnPathname(pathname);
  const segments = path.split('/').filter(Boolean);
  if (segments.length === 0) return [];

  if (segments[0] === 'country') {
    if (segments.length === 5 && segments[2] === 'place') {
      const cc = segments[1]!;
      if (!isGlobeCountry(cc)) return null;
      const divisionCode = segments[3]!.toLowerCase();
      const slug = segments[4]!.toLowerCase();
      const divisionKind = legacyAdminDivisionKind(cc as GlobeCountryCode, divisionCode);
      return ['country', cc, divisionKind, divisionCode, 'city', slug];
    }
    return segments;
  }

  const cc = segments[0];
  if (!isGlobeCountry(cc)) return null;

  const rest = segments.slice(1);
  const out = ['country', cc];

  if (rest.length === 0) return out;

  if (rest.length === 2 && rest[0] === 'county' && /^\d{5}$/.test(rest[1]!)) {
    return [...out, 'county', rest[1]!];
  }
  if (rest.length === 2 && rest[0] === 'zip' && /^\d{5}$/.test(rest[1]!)) {
    return [...out, 'zip', rest[1]!];
  }

  if (rest.length === 3 && (rest[0] === 'place' || rest[0] === 'city')) {
    const divisionKind = legacyAdminDivisionKind(cc as GlobeCountryCode, rest[1]!);
    return [...out, divisionKind, rest[1]!.toLowerCase(), 'city', rest[2]!.toLowerCase()];
  }

  if (rest.length === 1 && NATIONAL_LAYER_KEYS.has(rest[0]!)) {
    return [...out, 'layer', rest[0]!];
  }

  if (rest.length === 2 && isDivisionKind(cc as GlobeCountryCode, rest[0]!) && rest[1] === 'index') {
    return [...out, 'layer', rest[0]!];
  }

  if (rest.length === 2 && isDivisionKind(cc as GlobeCountryCode, rest[0]!)) {
    return [...out, rest[0]!, rest[1]!.toLowerCase()];
  }

  if (rest.length === 3 && isDivisionKind(cc as GlobeCountryCode, rest[0]!)) {
    if (rest[2] === 'cities-index') {
      return [...out, rest[0]!, rest[1]!.toLowerCase(), 'city'];
    }
    if (DIVISION_LAYER_KEYS.includes(rest[2] as GlobeLayerKind)) {
      return [...out, rest[0]!, rest[1]!.toLowerCase(), rest[2]!];
    }
  }

  if (
    rest.length === 4 &&
    isDivisionKind(cc as GlobeCountryCode, rest[0]!) &&
    DIVISION_LAYER_KEYS.includes(rest[2] as GlobeLayerKind)
  ) {
    if (isCatalogIndexValue(rest[3]!)) {
      return [...out, rest[0]!, rest[1]!.toLowerCase(), rest[2]!];
    }
    if (rest[2] === 'city') {
      return [...out, rest[0]!, rest[1]!.toLowerCase(), 'city', rest[3]!.toLowerCase()];
    }
  }

  if (rest.length === 3 && rest[0] === 'state' && /^\d{5}$/.test(rest[2]!)) {
    return [...out, 'county', rest[2]!];
  }

  return null;
}

function parseCountryKvSegments(segments: string[]): GlobeLogicalRoute | null {
  if (segments.length === 0) return { kind: 'root' };
  if (segments[0] !== 'country' || !segments[1]) return null;

  const country = segments[1] as GlobeCountryCode;
  if (!isGlobeCountry(country)) return null;

  const tail = segments.slice(2);
  if (tail.length === 0) return { kind: 'country', country };

  if (tail.length % 2 === 1) {
    const layer = tail[tail.length - 1]!;
    if (!DIVISION_LAYER_KEYS.includes(layer as GlobeLayerKind)) return null;
    const pairs = tail.slice(0, -1);
    if (pairs.length !== 2 || !isDivisionKind(country, pairs[0]!)) return null;
    return {
      kind: 'division-layer-catalog',
      country,
      divisionKind: pairs[0] as GlobeDivisionKind,
      divisionCode: pairs[1]!.toLowerCase(),
      layer: layer as GlobeLayerKind,
    };
  }

  const pairs: GlobeKvPair[] = [];
  for (let i = 0; i < tail.length; i += 2) {
    pairs.push({ key: tail[i]!, value: tail[i + 1]! });
  }

  if (pairs.length === 1 && pairs[0]!.key === 'layer') {
    return {
      kind: 'layer-catalog',
      country,
      layer: pairs[0]!.value as GlobeNationalLayerKind,
    };
  }

  if (pairs.length === 1 && pairs[0]!.key === 'county' && country === 'us') {
    return { kind: 'layer-shape', country, layer: 'county', id: pairs[0]!.value };
  }

  if (pairs.length === 1 && pairs[0]!.key === 'zip' && country === 'us') {
    return { kind: 'layer-shape', country, layer: 'zip', id: pairs[0]!.value };
  }

  if (pairs.length === 1 && isDivisionKind(country, pairs[0]!.key)) {
    return {
      kind: 'division',
      country,
      divisionKind: pairs[0]!.key as GlobeDivisionKind,
      divisionCode: pairs[0]!.value.toLowerCase(),
    };
  }

  if (
    pairs.length === 2 &&
    isDivisionKind(country, pairs[0]!.key) &&
    DIVISION_LAYER_KEYS.includes(pairs[1]!.key as GlobeLayerKind)
  ) {
    if (isCatalogIndexValue(pairs[1]!.value)) {
      return {
        kind: 'division-layer-catalog',
        country,
        divisionKind: pairs[0]!.key as GlobeDivisionKind,
        divisionCode: pairs[0]!.value.toLowerCase(),
        layer: pairs[1]!.key as GlobeLayerKind,
      };
    }
    if (pairs[1]!.key === 'city') {
      return {
        kind: 'division-layer-shape',
        country,
        divisionKind: pairs[0]!.key as GlobeDivisionKind,
        divisionCode: pairs[0]!.value.toLowerCase(),
        layer: 'city',
        slug: pairs[1]!.value.toLowerCase(),
      };
    }
  }

  return null;
}

export function parseGlobeLogicalRoute(pathname: string): GlobeLogicalRoute | null {
  const path = normalizeShapesCdnPathname(pathname);
  if (path === '/') return { kind: 'root' };

  const kvSegments = normalizeGlobeKvSegments(path);
  if (!kvSegments) return null;

  return parseCountryKvSegments(kvSegments);
}

export function buildGlobeLogicalBrowsePath(route: GlobeLogicalRoute): string {
  switch (route.kind) {
    case 'root':
      return '/';
    case 'country':
      return buildGlobeKvPath('country', route.country);
    case 'layer-catalog':
      return buildGlobeKvPath('country', route.country, 'layer', route.layer);
    case 'division':
      return buildGlobeKvPath('country', route.country, route.divisionKind, route.divisionCode);
    case 'division-layer-catalog':
      return buildGlobeKvPath(
        'country',
        route.country,
        route.divisionKind,
        route.divisionCode,
        route.layer
      );
    case 'division-layer-shape':
      return buildGlobeKvPath(
        'country',
        route.country,
        route.divisionKind,
        route.divisionCode,
        route.layer,
        route.slug
      );
    case 'layer-shape':
      return buildGlobeKvPath('country', route.country, route.layer, route.id);
    default: {
      const _exhaustive: never = route;
      return _exhaustive;
    }
  }
}

export function resolveGlobeLogicalCanonicalPath(pathname: string): string | null {
  const route = parseGlobeLogicalRoute(pathname);
  if (!route) return null;
  return buildGlobeLogicalBrowsePath(route);
}

export function resolveGlobeLogicalStoragePath(canonicalPath: string): string | null {
  const route = parseGlobeLogicalRoute(canonicalPath);
  if (route?.kind !== 'division-layer-shape' || route.layer !== 'city') return null;
  return `/country/${route.country}/${route.divisionKind}/${route.divisionCode}/city/${route.slug}`;
}

export function resolveGlobeLogicalDistPath(pathname: string): string | null {
  const path = normalizeShapesCdnPathname(pathname);

  const stateBoundaryJson =
    /^\/country\/(us|ca)\/(state|province|territory)\/([a-z]{2})\.json$/.exec(path);
  if (stateBoundaryJson) {
    return `/country/${stateBoundaryJson[1]}/${stateBoundaryJson[2]}/${stateBoundaryJson[3]}.json`;
  }

  const route = parseGlobeLogicalRoute(path);
  if (!route) return null;

  switch (route.kind) {
    case 'root':
      return '/index.json';
    case 'country':
      return `/country/${route.country}/index.json`;
    case 'layer-catalog':
      return `/country/${route.country}/${route.layer}/index.json`;
    case 'division':
      return `/country/${route.country}/${route.divisionKind}/${route.divisionCode}/index.json`;
    case 'division-layer-catalog':
      return `/country/${route.country}/${route.divisionKind}/${route.divisionCode}/${route.layer}/index.json`;
    case 'division-layer-shape':
      if (route.layer === 'city') {
        return `/country/${route.country}/${route.divisionKind}/${route.divisionCode}/city/${route.slug}`;
      }
      return null;
    case 'layer-shape':
      if (route.layer === 'county') return `/country/us/county/${route.id}`;
      if (route.layer === 'zip') return `/country/us/zip/${route.id}`;
      return null;
    default:
      return null;
  }
}

export function isGlobeLogicalCityShapePath(pathname: string): boolean {
  const route = parseGlobeLogicalRoute(pathname);
  return route?.kind === 'division-layer-shape' && route.layer === 'city';
}

/** @deprecated Use isGlobeLogicalCityShapePath */
export function isGlobeLogicalPlaceShapePath(pathname: string): boolean {
  return isGlobeLogicalCityShapePath(pathname);
}

export function isGlobeLogicalDivisionLayerCatalogPath(pathname: string): boolean {
  return parseGlobeLogicalRoute(pathname)?.kind === 'division-layer-catalog';
}

export function isGlobeLogicalBrowsePath(pathname: string): boolean {
  const route = parseGlobeLogicalRoute(pathname);
  if (!route) return false;
  if (route.kind === 'division-layer-shape' || route.kind === 'layer-shape') return false;
  if (
    route.kind === 'layer-catalog' &&
    route.country === 'ca' &&
    (route.layer === 'county' || route.layer === 'zip')
  ) {
    return false;
  }
  return true;
}

function nationalLayerTrailSegment(country: GlobeCountryCode, layer: GlobeLayerKind): string {
  return buildGlobeKvPath('country', country, 'layer', layer);
}

function divisionLayerCatalogTrail(
  country: GlobeCountryCode,
  divisionKind: GlobeDivisionKind,
  divisionCode: string,
  layer: GlobeLayerKind
): string[] {
  const trail: string[] = ['/', '/country', buildGlobeKvPath('country', country)];
  if (layer === 'city' || layer === 'county' || layer === 'zip') {
    trail.push(nationalLayerTrailSegment(country, layer));
  }
  trail.push(buildGlobeKvPath('country', country, divisionKind, divisionCode, layer));
  return trail;
}

export function resolveGlobeLogicalBrowseTrail(pathname: string): string[] | null {
  const route = parseGlobeLogicalRoute(pathname);
  if (!route) return null;

  switch (route.kind) {
    case 'root':
      return ['/'];
    case 'country':
      return ['/', '/country', buildGlobeKvPath('country', route.country)];
    case 'layer-catalog':
      return [
        '/',
        '/country',
        buildGlobeKvPath('country', route.country),
        buildGlobeKvPath('country', route.country, 'layer', route.layer),
      ];
    case 'division':
      return [
        '/',
        '/country',
        buildGlobeKvPath('country', route.country),
        buildGlobeKvPath('country', route.country, 'layer', route.divisionKind),
        buildGlobeLogicalBrowsePath(route),
      ];
    case 'division-layer-catalog':
      return divisionLayerCatalogTrail(route.country, route.divisionKind, route.divisionCode, route.layer);
    case 'division-layer-shape':
      return divisionLayerCatalogTrail(route.country, route.divisionKind, route.divisionCode, route.layer);
    case 'layer-shape':
      return [
        '/',
        '/country',
        buildGlobeKvPath('country', route.country),
        nationalLayerTrailSegment(route.country, route.layer),
      ];
    default: {
      const _exhaustive: never = route;
      return _exhaustive;
    }
  }
}

export function resolveGlobeLogicalParentBrowsePath(pathname: string): string | null {
  const route = parseGlobeLogicalRoute(pathname);
  if (!route) return null;

  switch (route.kind) {
    case 'division-layer-catalog':
      if (route.layer === 'city') return nationalLayerTrailSegment(route.country, 'city');
      if (route.layer === 'county') return nationalLayerTrailSegment(route.country, 'county');
      if (route.layer === 'zip') return nationalLayerTrailSegment(route.country, 'zip');
      return null;
    case 'division-layer-shape':
      return buildGlobeKvPath(
        'country',
        route.country,
        route.divisionKind,
        route.divisionCode,
        route.layer
      );
    default:
      return null;
  }
}

/** Canonical browse path, including legacy aliases and missing `city` layer keys. */
export function canonicalizeGlobeBrowsePath(pathname: string): string | null {
  const canonical = resolveGlobeLogicalCanonicalPath(pathname);
  if (canonical) return canonical;

  const path = normalizeShapesCdnPathname(pathname);
  const malformedCa =
    /^\/country\/ca\/(province|territory)\/([a-z]{2})\/([a-z0-9][a-z0-9-]*)$/.exec(path);
  if (malformedCa) {
    return buildGlobeKvPath(
      'country',
      'ca',
      malformedCa[1]!,
      malformedCa[2]!,
      'city',
      malformedCa[3]!
    );
  }

  const malformedUs = /^\/country\/us\/state\/([a-z]{2})\/([a-z0-9][a-z0-9-]*)$/.exec(path);
  if (malformedUs) {
    return buildGlobeKvPath(
      'country',
      'us',
      'state',
      malformedUs[1]!,
      'city',
      malformedUs[2]!
    );
  }

  const legacyGeohash = resolveLegacyGeohashPath(path);
  if (legacyGeohash) return legacyGeohash;

  return null;
}
