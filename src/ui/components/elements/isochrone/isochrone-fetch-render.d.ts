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
import { IsochroneBase } from './isochrone-base';
export declare class IsochroneFetchRender extends IsochroneBase {
    protected fetchAndRenderIsochrone(): Promise<void>;
}
