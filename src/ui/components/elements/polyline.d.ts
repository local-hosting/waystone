/**
 * Waystone Polyline Component
 *
 * Displays line/path shapes on the map with customizable styling
 *
 * Usage:
 * <ws-polyline points="[[40.7,-74],[40.8,-74],[40.8,-73.9]]" color="#ff0000" width="3"></ws-polyline>
 */
import { MapChildElement } from '../map-child-element';
import type { Bounds } from '@local-hosting/waystone/core/types';
export interface PolylineOptions {
    points: number[][];
    color?: string;
    opacity?: number;
    width?: number;
    visible?: boolean;
    interactive?: boolean;
    dashArray?: number[];
}
export declare class PolylineElement extends MapChildElement {
    static observedAttributes: string[];
    private sourceId;
    private layerId;
    constructor();
    protected onMapReady(): Promise<void>;
    /** Re-add polyline layers after map style change only when overlays were dropped. */
    protected onStyleLoad(): void;
    connectedCallback(): Promise<void>;
    private createPolyline;
    private createPolylineManually;
    private parsePoints;
    private parseDashArray;
    private setupInteractivity;
    private removeInteractivity;
    private removePolyline;
    private updateStyle;
    private toggleVisibility;
    private updateInteractivity;
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void;
    disconnectedCallback(): void;
    get points(): string | null;
    set points(value: string | number[][] | null);
    get color(): string;
    set color(value: string);
    get opacity(): number;
    set opacity(value: number);
    get progress(): number | null;
    set progress(value: number | null);
    get width(): number;
    set width(value: number);
    get visible(): boolean;
    set visible(value: boolean);
    get interactive(): boolean;
    set interactive(value: boolean);
    get dashArray(): string | null;
    set dashArray(value: string | number[] | null);
    getCoordinates(): number[][] | null;
    setCoordinates(points: number[][]): void;
    getBounds(): Bounds | null;
    getLength(): number;
    show(): void;
    hide(): void;
}
