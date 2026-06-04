/**
 * Vercel Edge Middleware — delegates routing to @corio-platforms/cdn/edge.
 */

import { next, rewrite } from '@vercel/functions';
import {
  GLOBE_CDN_VIEW_BROWSE_PATH,
  GLOBE_CDN_VIEW_SHAPE_PATH,
  isGlobeCdnBrowsePath,
  normalizeGlobeCdnPathname,
  prefersHtmlResponse,
  resolveGlobeCdnIndexPath,
  resolveGlobeCdnMiddlewareRewrite,
  type GlobeCdnEdgeRoutes,
} from './_generated/edge/index.js';

const VIEW_CONFIG_PATH = '/_view/config.json';
const VIEW_BROWSE_INDEX = '/index.html';
const INTERNAL_FETCH_HEADER = 'x-cdn-internal';

const FALLBACK_ROUTES: GlobeCdnEdgeRoutes = {
  version: 1,
  aliases: {},
  legacy: [{ source: '/counties/all', destination: '/us/counties/all' }],
};

declare global {
  // eslint-disable-next-line no-var
  var __globeCdnEdgeRoutes: GlobeCdnEdgeRoutes | undefined;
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

async function loadRoutes(request: Request): Promise<GlobeCdnEdgeRoutes> {
  if (globalThis.__globeCdnEdgeRoutes) return globalThis.__globeCdnEdgeRoutes;

  try {
    const routesUrl = new URL('/_edge/routes.json', request.url);
    const response = await fetch(routesUrl);
    if (response.ok) {
      globalThis.__globeCdnEdgeRoutes = (await response.json()) as GlobeCdnEdgeRoutes;
      return globalThis.__globeCdnEdgeRoutes;
    }
  } catch {
    // static CDN still serves canonical JSON paths
  }

  globalThis.__globeCdnEdgeRoutes = FALLBACK_ROUTES;
  return FALLBACK_ROUTES;
}

async function fetchShapeJson(request: Request, shapePath: string): Promise<Response> {
  const shapeUrl = new URL(shapePath, request.url);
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

function injectShapeSrc(html: string, shapePath: string): string {
  const filled = `<script type="application/json" id="globe-shape-src">${JSON.stringify(shapePath)}</script>`;
  if (html.includes(GLOBE_SHAPE_SRC_TAG)) return html.replace(GLOBE_SHAPE_SRC_TAG, filled);
  return html.replace(
    '<script type="module" src="/_view/shape.js">',
    `${filled}
  <script type="module" src="/_view/shape.js">`
  );
}

async function fetchShapeHtml(request: Request, shapePath: string): Promise<Response> {
  const viewUrl = new URL(GLOBE_CDN_VIEW_SHAPE_PATH, request.url);
  viewUrl.searchParams.set('src', shapePath);
  const htmlResponse = await fetch(viewUrl.toString());
  if (!htmlResponse.ok) {
    return new Response(htmlResponse.body, {
      status: htmlResponse.status,
      headers: htmlResponse.headers,
    });
  }
  const html = injectShapeSrc(await htmlResponse.text(), shapePath);
  return new Response(html, {
    status: htmlResponse.status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}

async function fetchBrowseHtml(request: Request, browsePath: string): Promise<Response> {
  if (browsePath === '/') {
    const htmlResponse = await fetch(new URL(VIEW_BROWSE_INDEX, request.url).toString());
    return new Response(htmlResponse.body, {
      status: htmlResponse.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      },
    });
  }

  const browseUrl = new URL(GLOBE_CDN_VIEW_BROWSE_PATH, request.url);
  browseUrl.searchParams.set('src', browsePath);
  const htmlResponse = await fetch(browseUrl.toString());
  return new Response(htmlResponse.body, {
    status: htmlResponse.status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}

export const config = {
  matcher: ['/_view/config.json', '/_view/shape.html', '/((?!_next/static|_next/image|favicon.ico|/_view/).*)'],
};

export default async function middleware(request: Request) {
  const url = new URL(request.url);

  if (request.headers.get(INTERNAL_FETCH_HEADER) === '1') {
    return next();
  }

  if (url.pathname === VIEW_CONFIG_PATH) {
    return viewConfigResponse();
  }

  if (url.pathname === GLOBE_CDN_VIEW_SHAPE_PATH) {
    const src = url.searchParams.get('src')?.trim();
    if (!src) {
      return Response.redirect(new URL('/us/states/index', request.url), 302);
    }
    const htmlResponse = await fetch(new URL(GLOBE_CDN_VIEW_SHAPE_PATH, request.url).toString(), {
      headers: { [INTERNAL_FETCH_HEADER]: '1' },
    });
    if (!htmlResponse.ok) return next();
    const html = injectShapeSrc(await htmlResponse.text(), src);
    return new Response(html, {
      status: htmlResponse.status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      },
    });
  }

  const routes = await loadRoutes(request);
  const pathname = normalizeGlobeCdnPathname(url.pathname);
  const prefersHtml = prefersHtmlResponse(
    request.headers.get('accept'),
    url.searchParams.get('format'),
    pathname
  );

  const rewritePlan = resolveGlobeCdnMiddlewareRewrite({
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

  if (prefersHtml && isGlobeCdnBrowsePath(pathname)) {
    return fetchBrowseHtml(request, pathname);
  }

  if (rewritePlan?.kind === 'path') {
    url.pathname = rewritePlan.targetPath;
    return rewrite(url);
  }

  const indexTarget = resolveGlobeCdnIndexPath(pathname);
  if (indexTarget && indexTarget !== pathname) {
    url.pathname = indexTarget;
    return rewrite(url);
  }

  return next();
}
