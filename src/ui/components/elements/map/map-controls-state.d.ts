/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapStyleSetup } from './map-style-setup';
export declare class MapControlsState extends MapStyleSetup {
    setControlsVisible(visible: boolean): void;
    /**
     * Check if controls are currently visible
     */
    areControlsVisible(): boolean;
    /**
     * Toggle controls visibility
     */
    toggleControls(): void;
    protected handleAttributeChange(name: string, _oldValue: string | null, newValue: string | null): void;
}
