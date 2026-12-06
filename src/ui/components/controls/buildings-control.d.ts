/**
 * Buildings Control Component
 *
 * Toggle 3D building extrusions via parent `ws-map` `buildings-enabled`.
 * Requires `buildings-min-zoom` on the map for extrusions to render.
 *
 * Usage:
 * <ws-control-buildings position="bottom-left"></ws-control-buildings>
 *
 * Dispatches bubbling `change` with `detail: { enabled: boolean }` after toggle.
 */
import { BaseControl } from '../base-control';
import { createBuildingsToggleControl } from './create-buildings-toggle-control';
export declare class BuildingsControlElement extends BaseControl {
    static observedAttributes: string[];
    protected getDefaultPosition(): string;
    protected createControl(): Promise<ReturnType<typeof createBuildingsToggleControl>>;
}
