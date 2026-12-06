/**
 * Waystone H3 Component
 *
 * Displays H3 hexagon cells on the map
 *
 * Usage:
 * <gk-h3 lat="40.7128" lng="-74.0060" resolution="8"></gk-h3>
 * <gk-h3 h3-index="8828308281fffff"></gk-h3>
 * <gk-h3 lat="40.7128" lng="-74.0060" ring-k="2"></gk-h3>
 */
import { MapChildElement } from '../map-child-element';
export interface H3Options {
    lat?: number;
    lng?: number;
    h3Index?: string;
    resolution?: number;
    color?: string;
    opacity?: number;
    strokeColor?: string;
    strokeWidth?: number;
    ringK?: number;
    ringOpacity?: number;
}
export declare class H3Element extends MapChildElement {
    static observedAttributes: string[];
    private sourceId;
    private lineLayerId;
    private fillLayerId;
    private currentH3Index;
    private currentRingK;
    private interactiveBound;
    constructor();
    protected onMapReady(): Promise<void>;
    /** Re-add H3 layers after map style change (e.g. theme toggle). */
    protected onStyleLoad(): void;
    private ensureLayerIds;
    connectedCallback(): Promise<void>;
    private styleReadyWait;
    private renderH3Frame;
    private renderH3Generation;
    private scheduleRenderH3;
    /** Drop and re-add H3 layers (e.g. after orphan layer prune on shell resume). */
    refreshScopeLayers(): void;
    private renderH3;
    private addH3Layers;
    private fillOpacityPaint;
    private bindFillInteractivity;
    private unbindFillInteractivity;
    private removeH3;
    protected onMapUnload(): void;
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void;
    private toggleVisibility;
    disconnectedCallback(): void;
    get resolution(): number;
    get color(): string;
    get opacity(): number;
    get strokeColor(): string;
    get strokeWidth(): number;
    get ringK(): number;
    get ringOpacity(): number;
    get visible(): boolean;
    get interactive(): boolean;
    setH3Index(h3Index: string): void;
    setCoordinates(lat: number, lng: number, resolution?: number): void;
    getH3Index(): string | null;
    show(): void;
    hide(): void;
}
