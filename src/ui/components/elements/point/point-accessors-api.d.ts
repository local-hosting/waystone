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
import { PointSelectRuntime } from './point-select-runtime';
import type { DMA } from '@local-hosting/waystone/core';
export declare class PointAccessorsApi extends PointSelectRuntime {
    /**
     * Return this point as a GeoJSON Feature for parent gk-point-layer to aggregate.
     * Used when this gk-point is a child of gk-point-layer (shared layers).
     */
    getFeatureData(): GeoJSON.Feature | null;
    /** Nielsen DMA at this point (loads crosswalk when needed). */
    resolveDma(): Promise<DMA | null>;
    updatePosition(lat: number, lng: number): void;
    updateStyle(color?: string, size?: number, opacity?: number): void;
}
