/**
 * Combined bottom-left map toggles: 3D terrain (top) + saved scope hex (bottom).
 *
 * <ws-control-layer-toggles position="bottom-left"></ws-control-layer-toggles>
 *
 * `change` → `detail: { toggle: 'terrain' | 'savedScope', enabled: boolean }`
 */
import { BaseControl } from '../base-control';
import { createLayerTogglesControl } from './create-layer-toggles-control';
export declare class LayerTogglesControlElement extends BaseControl {
    static observedAttributes: string[];
    protected getDefaultPosition(): string;
    protected createControl(): Promise<ReturnType<typeof createLayerTogglesControl>>;
}
