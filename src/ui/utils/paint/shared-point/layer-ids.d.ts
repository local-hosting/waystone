import type { MapInstance } from '../../../providers/types';
export interface SharedPointLayerIds {
    sourceId: string;
    glowLayerId: string;
    pointLayerId: string;
}
/** Outer white (or custom) stroke drawn outside the colored ring. */
export declare function sharedPointOuterStrokeLayerId(pointLayerId: string): string;
export declare function sharedPointGlassLayerId(pointLayerId: string): string;
export declare function sharedPointSelectionBadgeLayerId(pointLayerId: string): string;
export declare function sharedPointSelectionBadgeOuterLayerId(pointLayerId: string): string;
/** Hide circle selection-source disks (idle / clear). */
export declare function hideFloatingBadgeCircleSelectionLayers(map: MapInstance, pointLayerId: string): void;
/** Hide rounded selection-source symbol stack (idle / resource clear). */
export declare function hideFloatingBadgeRoundedSelectionLayers(map: MapInstance, pointLayerId: string): void;
/** Clear every selection-source layer (places + resources). */
export declare function hideAllFloatingBadgeSelectionLayers(map: MapInstance, pointLayerId: string): void;
export declare function sharedPointHoverBadgeLayerId(pointLayerId: string): string;
export declare function sharedPointHoverBadgeOuterLayerId(pointLayerId: string): string;
export declare function sharedPointSelectionRingLayerId(pointLayerId: string): string;
/**
 * Layers that should receive pointer events for floating-badge / shared points.
 * Omit the opacity-0 selection ring — empty ring hits steal click dedup from real badges.
 */
export declare function sharedPointHitLayerIds(pointLayerId: string, glowLayerId: string): string[];
/** Mapbox Standard style slot for venue overlays above 3D buildings. */
export declare const MAPBOX_VENUE_OVERLAY_SLOT = "top";
/**
 * Viewport-floated **place** badge circles must never use full depth occlusion — Mapbox
 * hides the lifted disc while ground shadow (glow) and hit targets keep working.
 * Resource bodies use {@link sharedPointVenueSymbolLayerIds} instead.
 */
export declare const SHARED_POINT_FLOATING_BADGE_CIRCLE_OCCLUSION_OPACITY = 0;
export declare function isSharedPointTerrainDraped(map: MapInstance): boolean;
export declare function isSharedPoint3dBuildingsMounted(map: MapInstance): boolean;
/** True when draped terrain or waystone 3D buildings need marker depth heal. */
export declare function isSharedPoint3dSurfaceActive(map: MapInstance): boolean;
export type SharedPointFloatedVenueHealOptions = {
    /** Mapbox Standard `top` slot — only while terrain drapes. */
    venueTopSlot?: boolean;
    circleEmissive?: boolean;
};
type MapWithStyleSlots = MapInstance & {
    setSlot?: (layerId: string, slot?: string | null) => void;
    setLayoutProperty?: (layerId: string, name: string, value: unknown) => void;
    moveLayer?: (layerId: string, beforeId?: string) => void;
};
/**
 * Mapbox Standard forbids moveLayer across slots and console.errors before throwing.
 * Align both layers to the same slot (prefer existing / venue `top`) then move.
 */
export declare function moveSharedPointLayer(map: MapInstance, layerId: string, beforeId?: string): void;
/** Circle / symbol / line paint so GeoJSON overlays stay visible over terrain mesh. */
export declare function healOverlayLayerAbove3dTerrain(map: MapWithStyleSlots, layerId: string, layerType: string): void;
/** Idempotent depth baseline for place circle badge layers (not ground shadows). */
export declare function ensureSharedPointFloatingBadgeCircleDepth(map: MapInstance, pointLayerId: string): void;
/** Floated place circles + resource symbols — `top` slot on Mapbox Standard; emissive when terrain drapes. */
export declare function applySharedPointFloatedVenueLayersAboveBasemap(map: MapInstance, ids: Pick<SharedPointLayerIds, 'pointLayerId'>, options?: SharedPointFloatedVenueHealOptions): void;
/** Venue markers above Corio / Mapbox Standard 3D buildings and `ws-3d-buildings`. */
export declare function applySharedPointLayersAbove3dExtrusions(map: MapInstance, ids: Pick<SharedPointLayerIds, 'glowLayerId' | 'pointLayerId'>): void;
/**
 * Undo 3D-only heal when terrain and buildings are off.
 * Ground shadows return to full depth testing; place badge circles stay viewport-unoccluded.
 */
export declare function revertSharedPointLayersFrom3dExtrusions(map: MapInstance, ids: Pick<SharedPointLayerIds, 'glowLayerId' | 'pointLayerId'>): void;
/** Keep ground shadows and floated badges correct for terrain, buildings, or flat Standard. */
export declare function syncSharedPointLayersFor3dSurface(map: MapInstance, ids: Pick<SharedPointLayerIds, 'glowLayerId' | 'pointLayerId'>): void;
/** @deprecated Use {@link applySharedPointLayersAbove3dExtrusions}. */
export declare function applySharedPointMarkerPitchAboveExtrusions(map: MapInstance, pointLayerId: string, glowLayerId?: string): void;
export {};
