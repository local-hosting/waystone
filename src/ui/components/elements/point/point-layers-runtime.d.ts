/**
 * Waystone Point Component
 *
 * Creates simple geometric points/dots on the map for marking coordinates.
 * Optional glow: set glow or glow="true" for a halo behind the point (off by default). Use glow-color or leave unset to match the point color.
 * Visual states: hover (on mouseover), selected (ring + shadow; attribute `selected` or focus()/blur()).
 *
 * Usage:
 * <ws-point lat="40.7128" lng="-74.0060" color="#ff0000" size="8"></ws-point>
 * <ws-point lat="40.7128" lng="-74.0060" color="#ff0000" size="8" glow></ws-point>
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
import { PointStyleGetters } from './point-style-getters';
export declare class PointLayersRuntime extends PointStyleGetters {
    protected addPoint(): void;
    protected createPointLayers(pointData: GeoJSON.FeatureCollection, _featureId: string): void;
    protected setHoverAt(coordinates: [number, number] | null): void;
    protected setupInteractions(_featureId: string): void;
    /**
     * Remove only map event listeners (used on ws-map-unload before map.remove()).
     * Does not remove layers; map.remove() destroys the map.
     */
    protected removeMapListeners(): void;
}
