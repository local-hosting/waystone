/**
 * Globe CDN URL rewrite for apps that opt into a same-origin dev proxy.
 * Geokit demos and gk-layer fetch mapto.link directly.
 */

export const FW_SHAPES_DEV_PROXY_PREFIX = '/__globe-cdn';

export type ShapesCdnDevProxyOptions = {
  enabled: boolean;
  cdnBaseUrl: string;
  proxyPrefix?: string;
};

function cdnOrigin(cdnBaseUrl: string): string {
  return new URL(cdnBaseUrl).origin;
}

/** Rewrite absolute Globe CDN URLs to a same-origin dev proxy prefix. */
export function rewriteShapesCdnUrlForDevProxy(
  url: string,
  options: ShapesCdnDevProxyOptions
): string {
  if (!options.enabled || typeof url !== 'string') return url;

  const prefix = options.proxyPrefix ?? FW_SHAPES_DEV_PROXY_PREFIX;

  try {
    const parsed = new URL(url, options.cdnBaseUrl);
    if (parsed.origin !== cdnOrigin(options.cdnBaseUrl)) return url;
    return `${prefix}${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}
