/**
 * Vercel Edge Middleware — delegates routing to ./edge/index.js.
 */

import { next, rewrite } from '@vercel/functions';
import {
  FW_SHAPES_VIEW_BROWSE_PATH,
  FW_SHAPES_VIEW_SHAPE_PATH,
  normalizeShapesCdnPathname,
  prefersHtmlResponse,
  resolveShapesCdnIndexPath,
  resolveShapesCdnMiddlewareRewrite,
  resolveShapesCdnShapeStoragePath,
  type ShapesCdnEdgeRoutes,
  extractBearerToken,
  shapesCdnPreflightResponse,
  shapesCdnDmaUnauthorizedResponse,
  isShapesCdnDmaAuthEnforced,
  isShapesCdnDmaProtectedPath,
  resolveShapesCdnJwtSecret,
  verifyShapesCdnIdentityJwt,
} from './host/edge/index.js';

const VIEW_CONFIG_PATH = '/_view/config.json';
const INTERNAL_FETCH_HEADER = 'x-cdn-internal';
const MAPTILER_API_PREFIX = '/__maptiler-api/';
const MAPTILER_CDN_PREFIX = '/__maptiler-cdn/';

function maptilerProxyReferer(): string | undefined {
  const explicit = process.env.MAPTILER_PROXY_REFERER?.trim();
  if (explicit) return explicit.endsWith('/') ? explicit : `${explicit}/`;
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/\/$/, '')}/`;
  return undefined;
}

async function proxyMaptiler(request: Request, upstreamOrigin: string, stripPrefix: string): Promise<Response> {
  const url = new URL(request.url);
  const upstreamPath = url.pathname.startsWith(stripPrefix)
    ? url.pathname.slice(stripPrefix.length)
    : url.pathname.replace(/^\//, '');
  const targetUrl = `${upstreamOrigin}/${upstreamPath}${url.search}`;
  const headers = new Headers();
  const referer = maptilerProxyReferer();
  if (referer) {
    headers.set('Referer', referer);
    headers.set('Origin', referer.replace(/\/$/, ''));
  }
  const upstream = await fetch(targetUrl, { method: request.method, headers });
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'application/octet-stream',
      'Cache-Control': upstream.headers.get('Cache-Control') ?? 'public, max-age=3600, stale-while-revalidate=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

const FALLBACK_ROUTES: ShapesCdnEdgeRoutes = {
  version: 1,
  legacy: [],
};

declare global {
  // eslint-disable-next-line no-var
  var __globeCdnEdgeRoutes: ShapesCdnEdgeRoutes | undefined;
}

declare const process: {
  env: Record<string, string | undefined>;
};

function viewConfigResponse(): Response {
  const maptilerKey =
    process.env.MAPTILER_KEY ?? process.env.VITE_MAPTILER_KEY ?? '';
  return Response.json(
    { maptilerKey },
    {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Type': 'application/json; charset=utf-8',
      },
    }
  );
}

async function loadRoutes(request: Request): Promise<ShapesCdnEdgeRoutes> {
  if (globalThis.__globeCdnEdgeRoutes) return globalThis.__globeCdnEdgeRoutes;

  try {
    const routesUrl = new URL('/_edge/routes.json', request.url);
    const response = await fetch(routesUrl, {
      headers: { [INTERNAL_FETCH_HEADER]: '1' },
    });
    if (response.ok) {
      globalThis.__globeCdnEdgeRoutes = (await response.json()) as ShapesCdnEdgeRoutes;
      return globalThis.__globeCdnEdgeRoutes;
    }
  } catch {
    // static CDN still serves canonical JSON paths
  }

  globalThis.__globeCdnEdgeRoutes = FALLBACK_ROUTES;
  return FALLBACK_ROUTES;
}

async function fetchShapeJson(request: Request, shapePath: string): Promise<Response> {
  const storagePath = resolveShapesCdnShapeStoragePath(shapePath);
  const shapeUrl = new URL(storagePath, request.url);
  const jsonResponse = await fetch(shapeUrl.toString(), {
    headers: { [INTERNAL_FETCH_HEADER]: '1' },
  });
  return new Response(jsonResponse.body, {
    status: jsonResponse.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}

const GLOBE_SHAPE_SRC_TAG =
  '<script type="application/json" id="globe-shape-src"></script>';
const GLOBE_VIEW_CONFIG_TAG =
  '<script type="application/json" id="globe-view-config"></script>';

function injectShapeSrc(html: string, shapePath: string): string {
  const filled = `<script type="application/json" id="globe-shape-src">${JSON.stringify(shapePath)}</script>`;
  if (html.includes(GLOBE_SHAPE_SRC_TAG)) return html.replace(GLOBE_SHAPE_SRC_TAG, filled);
  return html.replace(
    '<script type="module" src="/_view/shape.js">',
    `${filled}
  <script type="module" src="/_view/shape.js">`
  );
}

function injectViewConfig(html: string): string {
  const maptilerKey =
    process.env.MAPTILER_KEY ?? process.env.VITE_MAPTILER_KEY ?? '';
  if (!maptilerKey) return html;

  const filled = `<script type="application/json" id="globe-view-config">${JSON.stringify({ maptilerKey }).replace(/</g, '\\u003c')}</script>`;
  if (html.includes(GLOBE_VIEW_CONFIG_TAG)) return html.replace(GLOBE_VIEW_CONFIG_TAG, filled);
  return html.replace(
    '<script type="module" src="/_view/shape.js">',
    `${filled}
  <script type="module" src="/_view/shape.js">`
  );
}

function injectShapePage(html: string, shapePath: string): string {
  return injectViewConfig(injectShapeSrc(html, shapePath));
}

async function fetchShapeHtml(request: Request, shapePath: string): Promise<Response> {
  const viewUrl = new URL(FW_SHAPES_VIEW_SHAPE_PATH, request.url);
  const htmlResponse = await fetch(viewUrl.toString(), {
    headers: { [INTERNAL_FETCH_HEADER]: '1' },
  });
  if (!htmlResponse.ok) {
    return new Response(htmlResponse.body, {
      status: htmlResponse.status,
      headers: htmlResponse.headers,
    });
  }
  const html = injectShapePage(await htmlResponse.text(), shapePath);
  return new Response(html, {
    status: htmlResponse.status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}

export const config = {
  matcher: [
    '/_view/config.json',
    '/_view/shape.html',
    '/__maptiler-api/:path*',
    '/__maptiler-cdn/:path*',
    '/((?!_next/static|_next/image|favicon.ico|/_view/|/_edge/).*)',
  ],
};

export default async function middleware(request: Request) {
  const url = new URL(request.url);

  if (request.headers.get(INTERNAL_FETCH_HEADER) === '1') {
    return next();
  }

  if (request.method === 'OPTIONS') {
    return shapesCdnPreflightResponse();
  }

  if (url.pathname === VIEW_CONFIG_PATH) {
    const maptilerKey =
      process.env.MAPTILER_KEY ?? process.env.VITE_MAPTILER_KEY ?? '';
    if (maptilerKey) {
      return viewConfigResponse();
    }
    return next();
  }

  if (url.pathname.startsWith(MAPTILER_API_PREFIX)) {
    return proxyMaptiler(request, 'https://api.maptiler.com', MAPTILER_API_PREFIX);
  }

  if (url.pathname.startsWith(MAPTILER_CDN_PREFIX)) {
    return proxyMaptiler(request, 'https://cdn.maptiler.com', MAPTILER_CDN_PREFIX);
  }

  if (
    url.pathname === FW_SHAPES_VIEW_SHAPE_PATH ||
    url.pathname === FW_SHAPES_VIEW_BROWSE_PATH
  ) {
    const src = url.searchParams.get('src')?.trim();
    if (!src) {
      return Response.redirect(new URL('/', request.url), 302);
    }
    const htmlResponse = await fetch(new URL(FW_SHAPES_VIEW_SHAPE_PATH, request.url).toString(), {
      headers: { [INTERNAL_FETCH_HEADER]: '1' },
    });
    if (!htmlResponse.ok) return next();
    const html = injectShapePage(await htmlResponse.text(), src);
    return new Response(html, {
      status: htmlResponse.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      },
    });
  }

  const routes = await loadRoutes(request);
  const pathname = normalizeShapesCdnPathname(url.pathname);

  if (isShapesCdnDmaAuthEnforced(process.env) && isShapesCdnDmaProtectedPath(pathname)) {
    const secret = resolveShapesCdnJwtSecret(process.env);
    const token = extractBearerToken(request.headers.get('authorization'));
    if (
      !secret ||
      !token ||
      !(await verifyShapesCdnIdentityJwt(token, secret, { pathname })).ok
    ) {
      return shapesCdnDmaUnauthorizedResponse();
    }
  }
  const prefersHtml = prefersHtmlResponse(request.headers.get('accept'), pathname);

  const rewritePlan = resolveShapesCdnMiddlewareRewrite({
    pathname,
    routes,
    prefersHtml,
  });

  if (rewritePlan?.kind === 'redirect') {
    return Response.redirect(new URL(rewritePlan.targetPath, request.url), 302);
  }

  if (rewritePlan?.kind === 'view') {
    return fetchShapeHtml(request, rewritePlan.canonicalShapePath);
  }

  if (rewritePlan?.kind === 'json') {
    return fetchShapeJson(request, rewritePlan.canonicalShapePath);
  }

  if (rewritePlan?.kind === 'path') {
    url.pathname = rewritePlan.targetPath;
    return rewrite(url);
  }

  const indexTarget = resolveShapesCdnIndexPath(pathname);
  if (indexTarget && indexTarget !== pathname) {
    url.pathname = indexTarget;
    return rewrite(url);
  }

  return next();
}
