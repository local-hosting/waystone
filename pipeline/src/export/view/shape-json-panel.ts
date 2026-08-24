import {
  resolveLegacyCountryScopedPath,
  resolveLegacyGeohashPath,
} from '../../../../host/edge/edge-routes.js';

export function normalizeShapePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.replace(/\/+$/, '') || '/';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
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

export function formatHighlightedJson(raw: unknown): string {
  return highlightJson(JSON.stringify(raw, null, 2));
}
