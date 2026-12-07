/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapPublicNav } from './map-public-nav';
export declare class MapPublicQuery extends MapPublicNav {
    protected _onStyleLoadReaddLayers(): void;
    /**
     * Clear all child elements (points, polygons, etc.)
     * Used by map pool to reset maps when reassigning
     * Ensures proper cleanup by triggering disconnectedCallback on each child
     * Also cleans up any dangling layers/sources in the map
     */
    clearChildren(): void;
    /**
     * Get count of child elements by type
     * Used for debugging and verification
     */
    getChildCounts(): Record<string, number>;
}
