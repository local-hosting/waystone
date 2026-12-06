/**
 * Waystone Point Component
 *
 * Creates simple geometric points/dots on the map for marking coordinates.
 * Optional glow: set glow or glow="true" for a halo behind the point (off by default). Use glow-color or leave unset to match the point color.
 * Visual states: hover (on mouseover), selected (ring + shadow; attribute `selected` or focus()/blur()).
 *
 * Usage:
 * <gk-point lat="40.7128" lng="-74.0060" color="#ff0000" size="8"></gk-point>
 * <gk-point lat="40.7128" lng="-74.0060" color="#ff0000" size="8" glow></gk-point>
 */
import { MapChildElement } from '../../map-child-element';
import type { MapEvent } from '../../../providers/types';
export interface PointOptions {
    lat: number;
    lng: number;
    color?: string;
    size?: number;
    opacity?: number;
    blur?: number;
    strokeColor?: string;
    strokeWidth?: number;
    strokeOpacity?: number;
    shadow?: boolean;
    shadowColor?: string;
    shadowBlur?: number;
    shadowOpacity?: number;
    /** When true, show a halo/glow behind the point (default: false). */
    glow?: boolean;
    /** Glow color; defaults to the point color when not set. */
    glowColor?: string;
    glowOpacity?: number;
    glowBlur?: number;
    pointId?: string;
    pointName?: string;
}
export declare class PointBase extends MapChildElement {
    static observedAttributes: string[];
    protected sourceId: string | null;
    protected layerId: string | null;
    protected shadowLayerId: string | null;
    protected glowLayerId: string | null;
    protected hoverSourceId: string | null;
    protected hoverLayerId: string | null;
    /** Layer we attach mouseenter/mouseleave to (glow or main); for teardown only. */
    protected hoverEventLayerId: string | null;
    protected popupInstance: {
        remove: () => void;
    } | null;
    /** Last feature.properties shown in popup (for re-open after style change so tags/address persist). */
    protected _lastPopupProperties: Record<string, unknown> | null;
    /** Selected state: ring + shadow. Synced with selected attribute and focus()/blur(). */
    protected selectedLayers: {
        layerId: string;
        shadowLayerId: string;
        sourceId: string;
    } | null;
    protected clickHandler: ((e: MapEvent) => void) | null;
    protected mapClickHandler: ((e: MapEvent) => void) | null;
    protected clearHandler: ((event: Event) => void) | null;
    protected clearPopupHandler: ((event: Event) => void) | null;
    protected selectedCreatedTime: number | null;
    protected popupCreatedTime: number | null;
    constructor();
    protected hasGeneratedIds: boolean;
    protected _propLat?: number;
    protected _propLng?: number;
    protected _propColor?: string;
    protected _propSize?: number;
    protected _propOpacity?: number;
    protected _propBlur?: number;
    protected _propStrokeWidth?: number;
    protected _propStrokeColor?: string;
    protected _propStrokeOpacity?: number;
    protected _propShadow?: boolean;
    protected _propShadowColor?: string;
    protected _propShadowBlur?: number;
    protected _propShadowOpacity?: number;
    protected _propGlow?: boolean;
    protected _propGlowColor?: string;
    protected _propGlowOpacity?: number;
    protected _propGlowBlur?: number;
    protected _propPointId?: string;
    protected _propPointName?: string;
    /**
     * Apply stored create options as properties (not attributes)
     * This avoids JSDOM's buggy setAttribute for custom elements
     */
    protected applyCreateOptions(options: PointOptions): void;
    connectedCallback(): Promise<void>;
    protected onMapReady(): Promise<void>;
    /** Re-add point layers after map style change only when overlays were dropped. */
    protected onStyleLoad(): void;
    protected setupEventListeners(): void;
    /**
     * When inside a gk-point-layer, the parent owns the shared layers; this point only contributes data.
     */
    protected listingPopupProperties(): Record<string, unknown>;
    protected get isInsidePointLayer(): boolean;
}
