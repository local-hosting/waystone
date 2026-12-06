import { canonicalizeGlobeBrowsePath, isBrowsePath } from './globe-paths.js';
import { normalizeShapePath } from './shape-json-panel.js';

const BROWSE_HASH_PREFIX = 'browse=';

/** Parse `#map=…;browse=/,/country,/country/us,/country/us/dma` (comma-separated path trail). */
export function parseBrowseTrailFromHash(hash: string): string[] | null {
  if (!hash || hash === '#') return null;
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const browsePart = raw
    .split(';')
    .map((segment) => segment.trim())
    .find((segment) => segment.startsWith(BROWSE_HASH_PREFIX));
  if (!browsePart) return null;

  const encoded = browsePart.slice(BROWSE_HASH_PREFIX.length);
  if (!encoded) return null;

  const decoded = decodeURIComponent(encoded);
  const trail = decoded
    .split(',')
    .map((entry) => canonicalizeGlobeBrowsePath(entry.trim()) ?? normalizeShapePath(entry.trim()))
    .filter((entry) => entry === '/' || isBrowsePath(entry));

  if (trail.length === 0 || trail[0] !== '/') return null;
  return trail.filter((entry, index) => trail.indexOf(entry) === index);
}

export function formatBrowseTrailHash(trail: string[] | null | undefined): string | null {
  if (!trail || trail.length === 0) return null;
  const normalized = trail
    .map((entry) => canonicalizeGlobeBrowsePath(entry) ?? normalizeShapePath(entry))
    .filter((entry) => entry === '/' || isBrowsePath(entry));
  if (normalized.length === 0 || normalized[0] !== '/') return null;
  const deduped = normalized.filter((entry, index) => normalized.indexOf(entry) === index);
  return `${BROWSE_HASH_PREFIX}${encodeURIComponent(deduped.join(','))}`;
}

export function parseLocationHash(hash: string): { map: string | null; browse: string[] | null } {
  if (!hash || hash === '#') return { map: null, browse: null };
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const segments = raw.split(';').map((segment) => segment.trim()).filter(Boolean);

  let map: string | null = null;
  const browseParts: string[] = [];
  for (const segment of segments) {
    if (segment.startsWith('map=')) {
      map = segment;
      continue;
    }
    if (segment.startsWith(BROWSE_HASH_PREFIX)) {
      browseParts.push(segment);
    }
  }

  const browseTrail =
    browseParts.length > 0 ? parseBrowseTrailFromHash(`#${browseParts.join(';')}`) : null;

  return { map, browse: browseTrail };
}

export function formatLocationHash(options: {
  map?: string | null;
  browse?: string[] | null;
}): string {
  const parts: string[] = [];
  if (options.map) {
    parts.push(options.map.startsWith('map=') ? options.map : `map=${options.map}`);
  }
  const browse = formatBrowseTrailHash(options.browse);
  if (browse) parts.push(browse);
  return parts.length > 0 ? `#${parts.join(';')}` : '';
}

export function readBrowseTrailFromLocation(
  hash: string = typeof window !== 'undefined' ? window.location.hash : ''
): string[] | null {
  return parseLocationHash(hash).browse;
}

export function mergeBrowseHrefHash(href: string, hash: string): string {
  const path = normalizeShapePath(href.split('#')[0] ?? href);
  const { map, browse } = parseLocationHash(hash);
  const merged = formatLocationHash({ map, browse });
  return merged ? `${path}${merged}` : path;
}
