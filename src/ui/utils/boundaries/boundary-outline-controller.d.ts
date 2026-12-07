/**
 * Boundary outline controller — state + optional county lines with injected loaders.
 */
import type { FeatureCollection } from 'geojson';
export interface BoundaryOutlineMap {
    getZoom?(): number;
    getSource?(id: string): unknown;
    getLayer?(id: string): unknown;
    on?(event: string, handler: () => void): void;
    off?(event: string, handler: () => void): void;
}
export interface StateBoundaryMountResult {
    polygonSourceId: string;
    lineLayerId: string;
}
export interface CountyBoundaryMountResult {
    polygonSourceId: string;
    lineLayerId: string;
}
export interface BoundaryOutlineControllerDeps {
    addStateBoundaries: (map: BoundaryOutlineMap, states: FeatureCollection, config: unknown, beforeLayerId?: string) => FeatureCollection;
    removeStateBoundaries: (map: BoundaryOutlineMap, config: unknown) => void;
    applyStateLinePaint: (map: BoundaryOutlineMap, config: unknown) => void;
    refreshStateBoundaries: (map: BoundaryOutlineMap, states: FeatureCollection, config: unknown) => FeatureCollection | null;
    addCountyBoundaries: (map: BoundaryOutlineMap, counties: FeatureCollection, config: unknown, beforeLayerId?: string) => void;
    removeCountyBoundaries: (map: BoundaryOutlineMap, config: unknown) => void;
    stateConfig: unknown;
    countyConfig: unknown;
    countyMinZoom: number;
    loadStates: () => Promise<FeatureCollection | null>;
    loadCounties: () => Promise<FeatureCollection | null>;
    findInsertBefore?: (map: BoundaryOutlineMap) => string | undefined;
    stackBoundaryLayers?: (map: BoundaryOutlineMap) => void;
    countiesEnabled?: () => boolean;
    onStateDrawn?: (detail: Record<string, unknown>) => void;
    onCountyDrawn?: (detail: Record<string, unknown>) => void;
}
export declare function createBoundaryOutlineController(deps: BoundaryOutlineControllerDeps): {
    loadBoundaryOutlines: (wsMap: {
        getMap?: () => BoundaryOutlineMap | null;
    }) => Promise<void>;
    cleanup: () => void;
    isLayerCreated: () => boolean;
};
/** @deprecated use BoundaryOutlineMap */
export type AdminBoundaryOutlineMap = BoundaryOutlineMap;
/** @deprecated use BoundaryOutlineControllerDeps */
export type AdminBoundaryOutlineDeps = BoundaryOutlineControllerDeps;
/** @deprecated use createBoundaryOutlineController */
export declare const createAdminBoundaryOutlineController: typeof createBoundaryOutlineController;
