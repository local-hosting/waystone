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
import { PointLayersRuntime } from './point-layers-runtime';
export declare class PointSelectRuntime extends PointLayersRuntime {
    focus(): void;
    get selected(): boolean;
    protected canonicalPointFeature(fallback: GeoJSON.Feature): GeoJSON.Feature | null;
    protected handlePointSelect(feature: GeoJSON.Feature, pointId: string | null, pointName: string | null, lngLat: {
        lng: number;
        lat: number;
    }): void;
    /**
     * Apply selected visual state (white stroke ring + shadow). Hover glow is separate (hover only).
     */
    protected applySelectedVisual(feature: GeoJSON.Feature): void;
    /**
     * Clear selected state (remove ring + shadow). Same as blur().
     */
    blur(): void;
    protected removePoint(): void;
    protected updatePointStyle(): void;
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void;
    disconnectedCallback(): void;
}
