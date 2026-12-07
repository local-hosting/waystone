/**
 * Waystone Isochrone Component
 *
 * Displays isochrone (travel time) polygons on the map
 * Supports both smooth polygon rendering and H3 hexagon rendering
 *
 * Usage:
 * <ws-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving"></ws-isochrone>
 * <ws-isochrone lat="40.7128" lng="-74.0060" time="15" mode="driving" render="h3" h3-resolution="7"></ws-isochrone>
 */
export interface IsochroneOptions {
    lat: number;
    lng: number;
    time: number;
    mode?: 'driving' | 'walking' | 'cycling';
    color?: string;
    opacity?: number;
    strokeColor?: string;
    strokeWidth?: number;
    /** Pre-computed isochrone data (GeoJSON FeatureCollection) - skips API fetch when provided */
    data?: GeoJSON.FeatureCollection;
}
import { IsochroneUpgrade } from './isochrone-upgrade';
export declare class IsochroneElement extends IsochroneUpgrade {
    get time(): number;
    get mode(): 'driving' | 'walking' | 'cycling';
    get color(): string;
    get opacity(): number;
    get strokeColor(): string;
    get strokeWidth(): number;
    get visible(): boolean;
    /** Layer ID to insert isochrone layers before (consumer controls ordering). */
    get beforeLayer(): string | null;
    get render(): 'polygon' | 'h3';
    get h3Resolution(): number;
    /**
     * Get pre-computed isochrone data from the 'data' attribute or setData() call
     * Returns null if not set or invalid JSON
     */
    get storedData(): GeoJSON.FeatureCollection | null;
    /**
     * Set pre-computed isochrone data programmatically
     * This avoids stringifying large JSON in attributes.
     * The data is tagged with the current time/mode so it's only used when settings match.
     */
    setData(data: GeoJSON.FeatureCollection | null): void;
    refresh(): Promise<void>;
    show(): void;
    hide(): void;
}
