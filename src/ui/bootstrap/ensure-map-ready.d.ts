/**
 * Lazy waystone map bootstrap — UI providers, MapTiler SDK, optional Mapbox API.
 */
import type * as MapTilerSdkNamespace from '@maptiler/sdk';
import type { MapTilerTransformRequest } from '../config/maptiler-dev-proxy';
export type MapReadyPhaseHandler = (phase: string, elapsedMs?: number) => void;
export type EnsureMapReadyOptions = {
    /** Interactive backend to initialize. Defaults to MapTiler. */
    provider?: 'maptiler' | 'mapbox' | 'protomaps' | 'openfreemap' | 'open-maps' | 'carto' | 'stadia' | 'esri' | 'here' | 'tomtom' | 'azure' | 'osm' | 'overture';
    maptiler?: {
        apiKey?: string;
        transformRequest?: MapTilerTransformRequest | null;
        initTimeoutMs?: number;
    };
    mapbox?: {
        accessToken?: string;
        /** Single style URI override (locks light/dark unless styleUrls is set). */
        styleUrl?: string;
        /** Theme-keyed style URIs (e.g. Corio light/dark). */
        styleUrls?: {
            light?: string;
            dark?: string;
        };
        defer?: boolean;
        idleTimeoutMs?: number;
    };
    protomaps?: {
        apiKey?: string;
        styleUrl?: string;
        pmtilesUrl?: string;
        labelLanguage?: string;
    };
    maplibre?: {
        apiKey?: string;
        styleUrl?: string;
        styleUrls?: {
            light?: string;
            dark?: string;
        };
    };
    /** Geocoding/isochrone API routers — false for map-only embeds (skips node-only env in browser). */
    apiRouters?: boolean | 'defer';
    importThemeCss?: boolean;
    onPhase?: MapReadyPhaseHandler;
    /** Register `ws-map-collection` (home grids, pooled previews). Default false — `elements-lite` only. */
    registerMapCollection?: boolean;
};
type MapTilerSdkModule = typeof MapTilerSdkNamespace;
/** Apply SPA-safe MapTiler SDK config (telemetry/caching off, window global). */
export declare function applyMapTilerSdkConfig(maptilerModule: MapTilerSdkModule, apiKey?: string): void;
/** Start MapTiler SDK download/parse (separate chunk from waystone core). */
export declare function prefetchMapTilerSdk(apiKey?: string): Promise<MapTilerSdkModule>;
/** Ensure Mapbox API provider is ready (needed for live isochrones). */
export declare function ensureMapboxApiReady(accessToken?: string, maptilerApiKey?: string): Promise<void>;
/**
 * Ensure waystone custom elements are registered and MapTiler is initialised.
 * Cached — resolves immediately on subsequent calls with the same options shape.
 */
export declare function ensureMapReady(options?: EnsureMapReadyOptions): Promise<void>;
/** Reset cached bootstrap (tests only). */
export declare function resetMapReadyForTests(): void;
export {};
