import { isPublishedCellLayerId, resolvePublishedCellLayerId } from '../layers/cell-catalog-alias.js';
import { compactH3CellId } from '@local-hosting/waystone/h3';
import { resolveShapesCdnBaseUrl } from './config.js';

import type { ShapesCdnFetchOptions } from './fetch-options.js';

export type { ShapesCdnFetchOptions };

export type ShapesCdnBytesDetail = {
  url: string;
  bytes: number;
};

export type ShapesCdnBytesObserver = (detail: ShapesCdnBytesDetail) => void;

const shapesCdnBytesObservers = new Set<ShapesCdnBytesObserver>();

/** Host apps can observe JSON payload sizes from fetchShapesCdnJson. */
export function registerShapesCdnBytesObserver(observer: ShapesCdnBytesObserver): () => void {
  shapesCdnBytesObservers.add(observer);
  return () => shapesCdnBytesObservers.delete(observer);
}

function notifyShapesCdnBytes(detail: ShapesCdnBytesDetail): void {
  for (const observer of shapesCdnBytesObservers) {
    try {
      observer(detail);
    } catch {
      /* host observer must not break loader */
    }
  }
}

const H3_BUNDLE_PATH = /^\/h3\/([^/]+)\.json$/;

let publishedCellIds: Set<string> | null | undefined;

export function syncPublishedCellLayerIds(ids: Set<string> | null): void {
  publishedCellIds = ids;
}

export function clearPublishedCellLayerIdsCache(): void {
  publishedCellIds = undefined;
}

export function parseCellBundleIdFromPath(pathOrUrl: string): string | null {
  try {
    const path = pathOrUrl.startsWith('http')
      ? new URL(pathOrUrl).pathname
      : (pathOrUrl.split('?')[0] ?? pathOrUrl);
    const match = path.match(H3_BUNDLE_PATH);
    if (!match?.[1]) return null;
    return compactH3CellId(match[1]);
  } catch {
    return null;
  }
}

/** When false, callers should skip the network request for this cell bundle path. */
export function shouldFetchCellBundlePath(pathOrUrl: string): boolean {
  const cellId = parseCellBundleIdFromPath(pathOrUrl);
  if (!cellId) return true;
  if (publishedCellIds === undefined) return false;
  if (publishedCellIds === null || !publishedCellIds.size) return false;
  return isPublishedCellLayerId(cellId, publishedCellIds);
}

function rewriteCellBundlePath(pathOrUrl: string, publishedId: string): string {
  const cellId = parseCellBundleIdFromPath(pathOrUrl);
  if (!cellId || cellId === publishedId) return pathOrUrl;
  return pathOrUrl.replace(`/h3/${cellId}.json`, `/h3/${publishedId}.json`);
}

export function resolveShapesCdnRequestUrl(pathOrUrl: string, base: string): string {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  // Same-origin dev proxy prefix — do not rebase onto the remote CDN origin.
  if (pathOrUrl.startsWith('/__waystone-shapes')) {
    return pathOrUrl;
  }
  const clean = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  const trimmedBase = base.replace(/\/$/, '');
  if (!trimmedBase) return clean;
  return `${trimmedBase}${clean}`;
}

export function mergeShapesCdnInit(init?: RequestInit): RequestInit {
  const headers = new Headers(init?.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  return { ...init, headers };
}

export async function fetchShapesCdn(
  pathOrUrl: string,
  options?: ShapesCdnFetchOptions
): Promise<Response> {
  const base = resolveShapesCdnBaseUrl(options?.baseUrl);
  let url = resolveShapesCdnRequestUrl(pathOrUrl, base);
  const cellId = parseCellBundleIdFromPath(url);
  if (cellId && publishedCellIds?.size) {
    const publishedId = resolvePublishedCellLayerId(cellId, publishedCellIds);
    if (!publishedId) {
      return new Response(null, { status: 404, statusText: 'Not in cell layer catalog' });
    }
    url = rewriteCellBundlePath(url, publishedId);
  } else if (!shouldFetchCellBundlePath(url)) {
    return new Response(null, { status: 404, statusText: 'Not in cell layer catalog' });
  }
  return fetch(url, mergeShapesCdnInit(options?.init));
}

export async function fetchShapesCdnJson<T>(
  pathOrUrl: string,
  options?: ShapesCdnFetchOptions
): Promise<T | null> {
  try {
    const res = await fetchShapesCdn(pathOrUrl, options);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('text/html')) return null;
    const text = await res.text();
    if (text.length > 0) {
      notifyShapesCdnBytes({
        url: pathOrUrl,
        bytes: new TextEncoder().encode(text).byteLength,
      });
    }
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}
