import {
  resolveLegacyCountryScopedPath,
  resolveLegacyGeohashPath,
} from '../../../app/edge/edge-routes.js';

export function normalizeShapePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export type ShapeManifestCapability = {
  children?: readonly { id?: string }[];
};

export function manifestAdvertisesZipStateLookup(
  manifest: ShapeManifestCapability | null | undefined,
): boolean {
  return manifest?.children?.some((child) => child.id === 'zip') === true;
}

/** Canonical `.json` URL for a shape (extensionless paths serve HTML in browsers). */
export function rawJsonHref(src: string): string {
  const path = normalizeShapePath(src);
  const scoped = resolveLegacyGeohashPath(path) ?? resolveLegacyCountryScopedPath(path) ?? path;
  if (scoped.endsWith('.json')) return scoped;
  return `${scoped}.json`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const JSON_TOKEN_PATTERN =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\],:])/g;

/** Skip syntax highlighting above this serialized size — keeps browse UI responsive. */
export const MAX_HIGHLIGHT_JSON_CHARS = 256_000;

export type JsonPanelsLayout = 'catalog' | 'geojson' | 'split';

/** Which JSON panel sections are visible for catalog-only, geojson-only, or split browse. */
export function jsonPanelsLayoutState(mode: JsonPanelsLayout): {
  split: boolean;
  catalogHidden: boolean;
  geojsonHidden: boolean;
} {
  return {
    split: mode === 'split',
    catalogHidden: mode === 'geojson',
    geojsonHidden: mode === 'catalog',
  };
}

export function isBulkStatesGeometryPath(path: string): boolean {
  return /\/indexes\/states\.json$/.test(normalizeShapePath(path));
}

export function isCountryOutlineGeometryPath(path: string): boolean {
  return /\/indexes\/country\.json$/.test(normalizeShapePath(path));
}

function formatBytes(byteLength: number): string {
  if (byteLength < 1024) return `${byteLength} B`;
  if (byteLength < 1024 * 1024) return `${(byteLength / 1024).toFixed(1)} KB`;
  return `${(byteLength / (1024 * 1024)).toFixed(1)} MB`;
}

export function summarizeGeoJsonPayload(raw: unknown, byteLength?: number): string {
  if (raw && typeof raw === 'object') {
    const obj = raw as {
      type?: string;
      features?: Array<{ geometry?: { type?: string }; properties?: Record<string, unknown> }>;
      geometry?: { type?: string };
      properties?: Record<string, unknown>;
    };

    if (obj.type === 'FeatureCollection' && Array.isArray(obj.features)) {
      const geometryTypes = [
        ...new Set(obj.features.map((feature) => feature.geometry?.type).filter(Boolean)),
      ];
      const size = byteLength ?? safeJsonLength(raw);
      return [
        `FeatureCollection — ${obj.features.length.toLocaleString()} feature(s)`,
        geometryTypes.length ? `geometry: ${geometryTypes.join(', ')}` : null,
        size ? `~${formatBytes(size)}` : null,
        'Open raw link for full GeoJSON.',
      ]
        .filter(Boolean)
        .join('\n');
    }

    if (obj.type === 'Feature') {
      const name = obj.properties?.name;
      const size = byteLength ?? safeJsonLength(raw);
      const label = typeof name === 'string' && name.trim() ? name.trim() : 'Feature';
      return [
        `${label} (${obj.geometry?.type ?? 'geometry'})`,
        size ? `~${formatBytes(size)}` : null,
        'Open raw link for full GeoJSON.',
      ]
        .filter(Boolean)
        .join('\n');
    }
  }

  const size = byteLength ?? safeJsonLength(raw);
  return size
    ? `Large JSON payload (~${formatBytes(size)}) — open raw link for full content.`
    : 'Large JSON payload — open raw link for full content.';
}

function safeJsonLength(raw: unknown): number | null {
  try {
    return JSON.stringify(raw).length;
  } catch {
    return null;
  }
}

export function highlightJson(json: string): string {
  let result = '';
  let lastIndex = 0;

  for (const match of json.matchAll(JSON_TOKEN_PATTERN)) {
    const index = match.index ?? 0;
    result += escapeHtml(json.slice(lastIndex, index));

    const token = match[0];
    let className = 'json-punct';
    if (token.startsWith('"')) {
      className = /:$/.test(token) ? 'json-key' : 'json-string';
    } else if (token === 'true' || token === 'false') {
      className = 'json-boolean';
    } else if (token === 'null') {
      className = 'json-null';
    } else if (/^-?\d/.test(token)) {
      className = 'json-number';
    }

    result += `<span class="${className}">${escapeHtml(token)}</span>`;
    lastIndex = index + token.length;
  }

  result += escapeHtml(json.slice(lastIndex));
  return result;
}

export type JsonPanelDisplay = { html: string } | { text: string };

export function formatJsonPanelDisplay(raw: unknown): JsonPanelDisplay {
  let compact = '';
  try {
    compact = JSON.stringify(raw);
  } catch {
    return { text: 'Unable to serialize JSON.' };
  }

  if (compact.length > MAX_HIGHLIGHT_JSON_CHARS) {
    return { text: summarizeGeoJsonPayload(raw, compact.length) };
  }

  return { html: highlightJson(JSON.stringify(raw, null, 2)) };
}

export function formatHighlightedJson(raw: unknown): string {
  const display = formatJsonPanelDisplay(raw);
  return 'html' in display ? display.html : display.text;
}
