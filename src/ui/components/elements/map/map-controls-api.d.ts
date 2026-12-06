/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapSourceLayers } from './map-source-layers';
export declare class MapControlsApi extends MapSourceLayers {
    addControl(config: {
        /** Control type (e.g., 'navigation', 'fullscreen', 'scale', 'geolocate') */
        type: string;
        /** Control position (e.g., 'top-right', 'bottom-left') */
        position?: string;
        /** Additional attributes to set on the control */
        attributes?: Record<string, string>;
    }): HTMLElement | null;
    /**
     * Add multiple controls at once
     * @param configs - Array of control configurations
     * @returns Array of created control elements (nulls filtered out)
     */
    addControls(configs: Array<{
        type: string;
        position?: string;
        attributes?: Record<string, string>;
    }>): HTMLElement[];
}
