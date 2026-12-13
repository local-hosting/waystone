/**
 * Dev proxy helpers for MapTiler — rewrite tile/style URLs to same-origin proxy paths.
 * MapLibre web workers omit Referer, which breaks referrer-restricted API keys.
 */
export type MapTilerTransformRequest = (url: string, resourceType?: string) => {
    url: string;
};
export type MapTilerDevProxyOptions = {
    enabled: boolean;
    apiPrefix?: string;
    cdnPrefix?: string;
    proxyApiPrefix?: string;
    proxyCdnPrefix?: string;
};
/** Custom scheme so MapLibre workers ask the main thread to fetch proxied tiles. */
export declare const MAP_TILE_MAIN_THREAD_PROTOCOL = "localgeo";
/** Turn a same-origin `/__geo/` URL into `localgeo://host/__geo/…`. Other URLs pass through. */
export declare function toMainThreadGeoProxyUrl(url: string, pageOrigin?: string): string;
/** `localgeo://host/path` → `http(s)://host/path` for a main-thread fetch. */
export declare function httpUrlFromMainThreadGeoProxy(url: string, pageProtocol?: string): string;
export declare function loadMainThreadGeoProxy(params: {
    url: string;
    type?: string;
}, abortController: AbortController): Promise<{
    data: ArrayBuffer | unknown;
}>;
export type MainThreadProtocolHost = {
    addProtocol: (scheme: string, load: (params: {
        url: string;
        type?: string;
    }, abortController: AbortController) => Promise<{
        data: unknown;
    }>) => void;
};
/** Register `localgeo:` on the map library that creates the map. */
export declare function installMainThreadGeoProxyProtocol(host: MainThreadProtocolHost): void;
/** Rewrite MapTiler HTTPS URLs to same-origin dev proxy paths. */
export declare function rewriteMapTilerUrl(url: string, options: MapTilerDevProxyOptions): string;
export declare function createMapTilerDevTransformRequest(options: MapTilerDevProxyOptions): MapTilerTransformRequest;
/** Rewrite embedded style.json resource URLs (sources, sprite, glyphs) for dev proxy. */
export declare function rewriteMapTilerStyleResourceUrls(style: Record<string, unknown>, transformRequest: MapTilerTransformRequest): void;
/**
 * Expand TileJSON `url` sources into inline `tiles` templates with proxied paths.
 * MapLibre workers fetch tile PBFs without Referer — direct api.maptiler.com URLs 403
 * when the key is referrer-locked; transformRequest does not run in workers.
 */
export declare function inlineMapTilerTileJsonSources(style: Record<string, unknown>, transformRequest: MapTilerTransformRequest): Promise<void>;
export declare function mapTilerProviderConfig(apiKey: string, options: MapTilerDevProxyOptions): {
    apiKey: string;
    transformRequest?: MapTilerTransformRequest;
};
