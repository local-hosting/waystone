/**
 * Waystone Route Component
 *
 * A colored road line, distance marks, and a vehicle that follows progress.
 *
 * Usage:
 * <ws-route points="[[-122.4,37.8],[-122.3,37.7]]" color="#2563eb" progress="0.4"></ws-route>
 */
import { MapChildElement } from '../map-child-element';
export declare class RouteElement extends MapChildElement {
    static observedAttributes: string[];
    private sourceId;
    private lineLayerId;
    private pointSourceId;
    private pointLayerId;
    private vehicleSourceId;
    private vehicleLayerId;
    private bearing;
    connectedCallback(): Promise<void>;
    protected onMapReady(): Promise<void>;
    protected onStyleLoad(): void;
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void;
    disconnectedCallback(): void;
    get points(): string | null;
    set points(value: string | number[][] | null);
    get color(): string;
    set color(value: string);
    get progress(): number;
    set progress(value: number);
    get width(): number;
    set width(value: number);
    private sync;
    private readLine;
    private ensureLayers;
    private paintLine;
    private paintMarks;
    private paintVehicle;
    private markColor;
    private raise;
    private applyVisibility;
    private removeLayers;
}
