/**
 * Fullscreen Control Component
 *
 * Computer/display fullscreen via the Fullscreen API (not in-app layout expand).
 *
 * Usage:
 * <ws-control-fullscreen position="top-right"></ws-control-fullscreen>
 * <ws-control-fullscreen container=".map-shell" position="bottom-right"></ws-control-fullscreen>
 */
import { BaseControl } from '../base-control';
export declare class FullscreenControlElement extends BaseControl {
    static observedAttributes: string[];
    protected getDefaultPosition(): string;
    protected createControl(): Promise<any>;
    protected handleAttributeChange(name: string, oldValue: string | null, newValue: string | null): void;
}
