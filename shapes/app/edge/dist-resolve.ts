/**
 * Map canonical FW shapes CDN URLs to on-disk dist paths (mirrors serve-local / middleware).
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  normalizeShapesCdnPathname,
  resolveShapesCdnIndexPath,
  type ShapesCdnEdgeRoutes,
} from './edge-routes.js';
import { resolveShapesCdnShapeStoragePath } from './shape-routes.js';
import {
  prefersHtmlResponse,
  resolveShapesCdnMiddlewareRewrite,
} from './shape-view.js';

function urlPathJoin(...segments: string[]): string {
  return segments.filter(Boolean).join('/').replace(/\/+/g, '/');
}

const FALLBACK_ROUTES: ShapesCdnEdgeRoutes = { version: 1, legacy: [] };

export function loadShapesCdnEdgeRoutes(buildRoot: string): ShapesCdnEdgeRoutes {
  const routesPath = join(buildRoot, '_edge', 'routes.json');
  if (!existsSync(routesPath)) return FALLBACK_ROUTES;
  return JSON.parse(readFileSync(routesPath, 'utf8')) as ShapesCdnEdgeRoutes;
}

export function isShapesCdnRequestPath(pathname: string): boolean {
  if (!pathname || pathname === '/') return false;
  if (
    pathname.startsWith('/maps') ||
    pathname.startsWith('/cdn') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/node_modules') ||
    pathname.startsWith('/src')
  ) {
    return false;
  }
  return (
    pathname.startsWith('/country/') ||
    pathname.startsWith('/markets/') ||
    pathname.startsWith('/h3/') ||
    pathname.startsWith('/us/') ||
    pathname.startsWith('/ca/') ||
    pathname.startsWith('/_edge/') ||
    pathname.startsWith('/_view/') ||
    pathname === '/index.json' ||
    pathname === '/aliases.json'
  );
}

function resolveDistFile(distRoot: string, urlPath: string): string | null {
  const decoded = decodeURIComponent(urlPath.split('?')[0] || '/');
  const relative = decoded === '/' ? '/index.html' : decoded;
  const withoutJson = relative.endsWith('.json') ? relative.slice(0, -'.json'.length) : null;
  const candidates = [
    relative,
    withoutJson,
    `${relative}.json`,
    withoutJson ? `${withoutJson}.json` : null,
    urlPathJoin(relative, 'index.json'),
    urlPathJoin(relative, 'index.html'),
    withoutJson ? urlPathJoin(withoutJson, 'index.json') : null,
  ].filter((candidate): candidate is string => Boolean(candidate));

  const distResolved = resolve(distRoot);
  for (const candidate of candidates) {
    const filePath = join(distRoot, candidate);
    const normalizedFile = resolve(filePath);
    if (
      normalizedFile !== distResolved &&
      !normalizedFile.startsWith(`${distResolved}/`)
    ) {
      continue;
    }
    if (!existsSync(normalizedFile)) continue;
    try {
      if (statSync(normalizedFile).isFile()) return normalizedFile;
    } catch {
      continue;
    }
  }
  return null;
}

export type ShapesCdnDistRequest =
  | { kind: 'file'; filePath: string }
  | { kind: 'redirect'; location: string };

export function resolveShapesCdnDistRequest(
  buildRoot: string,
  pathname: string,
  acceptHeader: string | null,
): ShapesCdnDistRequest | null {
  const routes = loadShapesCdnEdgeRoutes(buildRoot);
  const normalized = normalizeShapesCdnPathname(pathname);
  const prefersHtml = prefersHtmlResponse(acceptHeader, normalized);

  const rewritePlan = resolveShapesCdnMiddlewareRewrite({
    pathname: normalized,
    routes,
    prefersHtml,
  });

  if (rewritePlan?.kind === 'redirect') {
    return { kind: 'redirect', location: rewritePlan.targetPath };
  }

  if (rewritePlan?.kind === 'json') {
    const storagePath = resolveShapesCdnShapeStoragePath(rewritePlan.canonicalShapePath);
    const filePath = resolveDistFile(buildRoot, storagePath);
    if (filePath) return { kind: 'file', filePath };
  }

  if (rewritePlan?.kind === 'path') {
    const filePath = resolveDistFile(buildRoot, rewritePlan.targetPath);
    if (filePath) return { kind: 'file', filePath };
  }

  if (rewritePlan?.kind === 'view') {
    const storagePath = resolveShapesCdnShapeStoragePath(rewritePlan.canonicalShapePath);
    const filePath = resolveDistFile(buildRoot, storagePath);
    if (filePath) return { kind: 'file', filePath };
  }

  const indexTarget = resolveShapesCdnIndexPath(normalized);
  if (indexTarget && indexTarget !== normalized) {
    const filePath = resolveDistFile(buildRoot, indexTarget);
    if (filePath) return { kind: 'file', filePath };
  }

  const filePath = resolveDistFile(buildRoot, normalized);
  if (filePath) return { kind: 'file', filePath };

  return null;
}
