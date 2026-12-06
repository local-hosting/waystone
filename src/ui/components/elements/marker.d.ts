/**
 * Marker Component
 *
 * Displays markers on the map with optional popups
 *
 * Usage:
 * <ws-marker lat="40.7128" lng="-74.006" popup="true" title="New York"></ws-marker>
 */
import { MapChildElement } from '../map-child-element';
export declare class MarkerElement extends MapChildElement {
    static observedAttributes: string[];
    private marker;
    private popupInstance;
    connectedCallback(): Promise<void>;
    protected onMapReady(): Promise<void>;
    private createMarker;
    private addPopup;
    private setupMarkerEvents;
    private removeMarker;
    disconnectedCallback(): void;
    protected handleAttributeChange(name: string, _oldValue: string | null, _newValue: string | null): void;
    private updatePosition;
    private updatePopup;
    private toggleVisibility;
    getMarker(): any;
    getPosition(): {
        lat: number;
        lng: number;
    };
    setPosition(lat: number, lng: number): void;
}
