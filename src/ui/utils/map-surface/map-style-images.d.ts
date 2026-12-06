/**
 * MapLibre / Mapbox GL idioms: `loadImage` → `addImage`, `styleimagemissing`.
 * @see https://maplibre.org/maplibre-gl-js/docs/API/classes/Map/#loadimage
 */
export type MapStyleImageOptions = {
    pixelRatio?: number;
    sdf?: boolean;
};
export type MapStyleImageHost = {
    loadImage?: (url: string, callback: (error?: Error | null, image?: HTMLImageElement | ImageBitmap | {
        width: number;
        height: number;
        data: ArrayBufferView;
    }) => void) => void;
    addImage?: (id: string, image: unknown, options?: MapStyleImageOptions) => void;
    hasImage?: (id: string) => boolean;
    removeImage?: (id: string) => void;
};
/** Skip Waystone 1×1 `styleimagemissing` placeholders for ids loaded via {@link loadMapStyleImageAndAdd}. */
export declare function reserveMapStyleImageIds(...ids: string[]): void;
export declare function isReservedMapStyleImageId(id: string): boolean;
export declare function clearReservedMapStyleImageIdsForTests(): void;
/** Hi-DPI raster pixels before `addImage` (use with {@link STYLE_IMAGE_PIXEL_RATIO}). */
export declare const DEFAULT_STYLE_IMAGE_RASTER_SIZE = 128;
/** MapLibre `pixelRatio` — keeps layout `icon-size` math on a 64px logical sprite. */
export declare const STYLE_IMAGE_PIXEL_RATIO = 2;
export declare function styleImageLayoutPixels(rasterSize?: number, pixelRatio?: number): number;
export type StyleImageRaster = {
    width: number;
    height: number;
    data: Uint8ClampedArray;
};
/** MapLibre `StyleImage` RGBA — reliable across MapTiler / Mapbox runtimes. */
export declare function rasterizeHtmlImageToStyleImage(img: CanvasImageSource, size?: number): StyleImageRaster;
/** MapLibre `loadImage` does not decode SVG data URLs — use `HTMLImageElement` → `addImage`. */
export declare function decodeHtmlImageAndAdd(map: MapStyleImageHost, id: string, url: string, options?: MapStyleImageOptions): Promise<void>;
/** Replace an existing sprite (e.g. 1×1 placeholder) before registering a real bitmap. */
export declare function replaceMapStyleImage(map: MapStyleImageHost, id: string, image: unknown, options?: MapStyleImageOptions): void;
/**
 * Idiomatic MapLibre / Mapbox: `map.loadImage(url, (err, image) => map.addImage(id, image))`.
 */
export declare function loadMapStyleImageAndAdd(map: MapStyleImageHost, id: string, url: string, options?: MapStyleImageOptions): Promise<void>;
