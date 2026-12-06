/**
 * Geolocate Control Component
 *
 * Provides user location tracking and display
 *
 * Usage:
 * <ws-control-geolocate position="top-left" track-user-location="false"></ws-control-geolocate>
 */
import { BaseControl } from '../base-control';
export declare class GeolocateControlElement extends BaseControl {
    static observedAttributes: string[];
    protected getDefaultPosition(): string;
    protected createControl(): Promise<any>;
    protected setupEventForwarding(): void;
    protected handleAttributeChange(name: string, oldValue: string | null, newValue: string | null): void;
}
