/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapFreezeRuntime } from './map-freeze-runtime';
export declare class MapBoundsFlyto extends MapFreezeRuntime {
    /**
     * Set map bounds with proper timing handling
     * Handles resize, fitBounds, and ensures visual update
     *
     * @param bbox - Bounding box [minLng, minLat, maxLng, maxLat]
     * @param options - Optional fitBounds options
     */
    setBounds(bbox: [number, number, number, number], options?: {
        padding?: number | {
            top: number;
            bottom: number;
            left: number;
            right: number;
        };
        pitch?: number;
        bearing?: number;
        maxZoom?: number;
        /** Camera transition length in ms; 0 = instant (default). */
        duration?: number;
    }): Promise<void>;
}
