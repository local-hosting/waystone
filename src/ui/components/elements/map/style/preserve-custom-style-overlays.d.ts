/**
 * Carry app-owned sources/layers across a basemap `setStyle` so theme swaps
 * do not drop venues, selection badges, hover clones, etc.
 */
export type StyleOverlaySpec = {
    sources?: Record<string, unknown>;
    layers?: Array<{
        id: string;
        source?: string;
        [key: string]: unknown;
    }>;
    [key: string]: unknown;
};
/** `ws-h3` scope previews — not durable app overlays across `setStyle`. */
export declare function isEphemeralWsH3StyleOverlayId(id: string): boolean;
/**
 * Merge previous custom overlays into the next basemap style.
 * Anything whose id is not already in `nextStyle` is treated as app-owned.
 */
export declare function preserveCustomStyleOverlays(previousStyle: StyleOverlaySpec | null | undefined, nextStyle: StyleOverlaySpec): StyleOverlaySpec;
/** Options bag for MapLibre / MapTiler `setStyle` theme swaps. */
export declare function mapStyleSwapOptions(): {
    diff: false;
    transformStyle: (previous: StyleOverlaySpec | undefined, next: StyleOverlaySpec) => StyleOverlaySpec;
};
/**
 * MapTiler's `setStyle` often ignores `transformStyle`. When the next style is already
 * an object, merge overlays from `previous` up front so venues never flash away.
 * URL/string styles still rely on `transformStyle` + remount safety nets.
 */
export declare function styleWithPreservedOverlays(previousStyle: StyleOverlaySpec | null | undefined, nextStyle: string | StyleOverlaySpec): string | StyleOverlaySpec;
export declare function setMapStyleOnceReady(map: {
    getStyle?: () => StyleOverlaySpec | null | undefined;
    isStyleLoaded?: () => boolean;
    once?: (event: string, handler: () => void) => unknown;
    setStyle?: (style: unknown, options?: object) => void;
} | null | undefined, nextStyle: string | StyleOverlaySpec, beforeSet?: () => void): void;
/** True when an app overlay source+layer survived a basemap style swap. */
export declare function mapHasOverlay(map: {
    getSource?: (id: string) => unknown;
    getLayer?: (id: string) => unknown;
} | null | undefined, sourceId: string | null | undefined, layerId: string | null | undefined): boolean;
