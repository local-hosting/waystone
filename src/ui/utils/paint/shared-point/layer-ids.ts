import type { MapInstance } from '../../../providers/types';

export interface SharedPointLayerIds {
  sourceId: string;
  glowLayerId: string;
  pointLayerId: string;
}

export function mapSupportsMapbox3dLayerProperties(map: MapInstance): boolean {
  try {
    const getContainer = map.getContainer as (() => HTMLElement | undefined) | undefined;
    const container = getContainer?.call(map);
    const provider = container?.closest?.('ws-map')?.getAttribute?.('provider');
    if (provider) return provider.toLowerCase() === 'mapbox';

    const canvas = map.getCanvas?.() as HTMLElement | undefined;
    const className = `${canvas?.className ?? ''} ${container?.className ?? ''}`;
    if (className.includes('maplibregl-')) return false;
    if (className.includes('mapboxgl-')) return true;
  } catch {
    // Preserve Mapbox extensions for provider-neutral mocks and detached maps.
  }
  return true;
}

/** Outer white (or custom) stroke drawn outside the colored ring. */
export function sharedPointOuterStrokeLayerId(pointLayerId: string): string {
  return `${pointLayerId}-outer-stroke`;
}

export function sharedPointGlassLayerId(pointLayerId: string): string {
  return `${pointLayerId}-glass`;
}

export function sharedPointSelectionBadgeLayerId(pointLayerId: string): string {
  return `${pointLayerId}-selection-badge`;
}

export function sharedPointSelectionBadgeOuterLayerId(pointLayerId: string): string {
  return `${pointLayerId}-selection-badge-outer`;
}

/** Hide circle selection-source disks (idle / clear). */
export function hideFloatingBadgeCircleSelectionLayers(
  map: MapInstance,
  pointLayerId: string,
): void {
  if (!map.setPaintProperty) return;
  for (const [layerId, prop, value] of [
    [sharedPointSelectionBadgeLayerId(pointLayerId), 'circle-opacity', 0],
    [sharedPointSelectionBadgeLayerId(pointLayerId), 'circle-stroke-opacity', 0],
    [sharedPointSelectionBadgeOuterLayerId(pointLayerId), 'circle-opacity', 0],
    [sharedPointSelectionBadgeOuterLayerId(pointLayerId), 'circle-stroke-opacity', 0],
    [`${pointLayerId}-selection-badge-icon`, 'icon-opacity', 0],
  ] as const) {
    if (!map.getLayer?.(layerId)) continue;
    try {
      map.setPaintProperty(layerId, prop, value);
    } catch {
      /* style swap */
    }
  }
}

/** Hide rounded selection-source symbol stack (idle / resource clear). */
export function hideFloatingBadgeRoundedSelectionLayers(
  map: MapInstance,
  pointLayerId: string,
): void {
  if (!map.setPaintProperty) return;
  for (const [layerId, prop, value] of [
    [`${pointLayerId}-selection-rounded-outer`, 'icon-opacity', 0],
    [`${pointLayerId}-selection-rounded-ring`, 'icon-opacity', 0],
    [`${pointLayerId}-selection-rounded-body`, 'icon-opacity', 0],
    [`${pointLayerId}-selection-badge-icon`, 'icon-opacity', 0],
  ] as const) {
    if (!map.getLayer?.(layerId)) continue;
    try {
      map.setPaintProperty(layerId, prop, value);
    } catch {
      /* style swap */
    }
  }
}

/** Clear every selection-source layer (places + resources). */
export function hideAllFloatingBadgeSelectionLayers(
  map: MapInstance,
  pointLayerId: string,
): void {
  hideFloatingBadgeCircleSelectionLayers(map, pointLayerId);
  hideFloatingBadgeRoundedSelectionLayers(map, pointLayerId);
}

export function sharedPointHoverBadgeLayerId(pointLayerId: string): string {
  return `${pointLayerId}-hover-badge`;
}

export function sharedPointHoverBadgeOuterLayerId(pointLayerId: string): string {
  return `${pointLayerId}-hover-badge-outer`;
}

export function sharedPointSelectionRingLayerId(pointLayerId: string): string {
  return `${pointLayerId}-selection-ring`;
}

/**
 * Layers that should receive pointer events for floating-badge / shared points.
 * Omit the opacity-0 selection ring — empty ring hits steal click dedup from real badges.
 */
export function sharedPointHitLayerIds(pointLayerId: string, glowLayerId: string): string[] {
  return [
    glowLayerId,
    pointLayerId,
    sharedPointOuterStrokeLayerId(pointLayerId),
    sharedPointGlassLayerId(pointLayerId),
    sharedPointSelectionBadgeLayerId(pointLayerId),
    sharedPointSelectionBadgeOuterLayerId(pointLayerId),
    sharedPointHoverBadgeLayerId(pointLayerId),
    sharedPointHoverBadgeOuterLayerId(pointLayerId),
    `${pointLayerId}-rounded-outer`,
    `${pointLayerId}-selection-rounded-outer`,
  ];
}

/** Mapbox Standard style slot for venue overlays above 3D buildings. */
export const MAPBOX_VENUE_OVERLAY_SLOT = 'top';

/**
 * Viewport-floated **place** badge circles must never use full depth occlusion — Mapbox
 * hides the lifted disc while ground shadow (glow) and hit targets keep working.
 * Resource bodies use {@link sharedPointVenueSymbolLayerIds} instead.
 */
export const SHARED_POINT_FLOATING_BADGE_CIRCLE_OCCLUSION_OPACITY = 0;

/** Matches `MAP_3D_BUILDINGS_LAYER_ID` in map-terrain-buildings (avoid circular import). */
const SHARED_POINT_3D_BUILDINGS_LAYER_ID = 'ws-3d-buildings';

export function isSharedPointTerrainDraped(map: MapInstance): boolean {
  const m = map as { getTerrain?: () => unknown };
  return Boolean(m.getTerrain?.());
}

export function isSharedPoint3dBuildingsMounted(map: MapInstance): boolean {
  const m = map as { getLayer?: (id: string) => unknown };
  return Boolean(m.getLayer?.(SHARED_POINT_3D_BUILDINGS_LAYER_ID));
}

/** True when draped terrain or waystone 3D buildings need marker depth heal. */
export function isSharedPoint3dSurfaceActive(map: MapInstance): boolean {
  return isSharedPointTerrainDraped(map) || isSharedPoint3dBuildingsMounted(map);
}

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

function layerStyleSlot(
  map: MapWithStyleSlots,
  layerId: string
): string | null | undefined {
  const layer = map.getLayer?.(layerId) as { slot?: string | null } | null | undefined;
  if (!layer || typeof layer !== 'object') return undefined;
  return layer.slot ?? undefined;
}

function setVenueLayerSlotTop(map: MapWithStyleSlots, layerId: string): void {
  try {
    map.setSlot?.(layerId, MAPBOX_VENUE_OVERLAY_SLOT);
  } catch {
    /* non–Mapbox Standard styles */
  }
}

/**
 * Mapbox Standard forbids moveLayer across slots and console.errors before throwing.
 * Align both layers to the same slot (prefer existing / venue `top`) then move.
 */
export function moveSharedPointLayer(
  map: MapInstance,
  layerId: string,
  beforeId?: string
): void {
  const m = map as MapWithStyleSlots;
  if (!m.getLayer?.(layerId)) return;

  const usesSlots = typeof m.setSlot === 'function';
  const canMoveLayer = typeof m.moveLayer === 'function';

  const terrainDraped = isSharedPointTerrainDraped(map);

  if (beforeId && !m.getLayer?.(beforeId)) {
    if (usesSlots && terrainDraped) {
      setVenueLayerSlotTop(m, layerId);
    } else if (canMoveLayer) {
      try {
        m.moveLayer!(layerId);
      } catch {
        /* style swap */
      }
    }
    return;
  }

  if (beforeId && usesSlots) {
    const beforeSlot = layerStyleSlot(m, beforeId);
    const layerSlot = layerStyleSlot(m, layerId);
    if (beforeSlot !== layerSlot) {
      const target = beforeSlot ?? layerSlot ?? (terrainDraped ? MAPBOX_VENUE_OVERLAY_SLOT : null);
      try {
        if (layerSlot !== target) m.setSlot!(layerId, target);
        if (beforeSlot !== target) m.setSlot!(beforeId, target);
      } catch {
        /* non–Mapbox Standard styles */
      }
    }
  }

  // Mapbox Standard: bare moveLayer(id) crosses style slots and errors.
  if (beforeId === undefined && usesSlots) {
    if (terrainDraped) {
      setVenueLayerSlotTop(m, layerId);
      return;
    }
    if (!canMoveLayer) return;
    try {
      m.moveLayer!(layerId);
    } catch {
      /* style swap */
    }
    return;
  }

  if (!canMoveLayer) return;

  try {
    if (beforeId !== undefined) m.moveLayer!(layerId, beforeId);
    else m.moveLayer!(layerId);
  } catch {
    /* style swap / concurrent mutation */
  }
}

/** Circle / symbol / line paint so GeoJSON overlays stay visible over terrain mesh. */
export function healOverlayLayerAbove3dTerrain(
  map: MapWithStyleSlots,
  layerId: string,
  layerType: string,
): void {
  if (layerType === 'circle') {
    healCircleLayerAbove3dExtrusions(map, layerId, floatedVenueHealOptionsForMap(map));
    return;
  }
  if (layerType === 'symbol') {
    healSymbolLayerAbove3dExtrusions(map, layerId);
    return;
  }
  if (layerType !== 'line' || !map.setPaintProperty) return;
  try {
    if (mapSupportsMapbox3dLayerProperties(map)) {
      map.setPaintProperty(layerId, 'line-occlusion-opacity', 0);
    }
    setVenueLayerSlotTop(map, layerId);
  } catch {
    /* mixed layer types */
  }
}

function ensureViewportFloatedCircleDepthBasics(
  map: MapWithStyleSlots,
  layerId: string,
): void {
  if (!map.getLayer?.(layerId) || !map.setPaintProperty) return;
  try {
    map.setPaintProperty(layerId, 'circle-pitch-alignment', 'viewport');
    map.setPaintProperty(layerId, 'circle-pitch-scale', 'viewport');
    if (mapSupportsMapbox3dLayerProperties(map)) {
      map.setPaintProperty(
        layerId,
        'circle-occlusion-opacity',
        SHARED_POINT_FLOATING_BADGE_CIRCLE_OCCLUSION_OPACITY,
      );
    }
  } catch {
    /* mixed layer types */
  }
}

/** Idempotent depth baseline for place circle badge layers (not ground shadows). */
export function ensureSharedPointFloatingBadgeCircleDepth(
  map: MapInstance,
  pointLayerId: string,
): void {
  const mapSlot = map as MapWithStyleSlots;
  for (const layerId of sharedPointBadgeCircleLayerIds(pointLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    ensureViewportFloatedCircleDepthBasics(mapSlot, layerId);
  }
}

function floatedVenueHealOptionsForMap(map: MapInstance): SharedPointFloatedVenueHealOptions {
  const terrainDraped = isSharedPointTerrainDraped(map);
  return {
    venueTopSlot: terrainDraped,
    circleEmissive: true,
  };
}

/** Re-stack floated venue layers above extrusions without crossing Mapbox Standard slots. */
function raiseSharedPointFloatedVenueLayersInLayerStack(
  map: MapWithStyleSlots,
  pointLayerId: string,
): void {
  if (typeof map.moveLayer !== 'function') return;
  const layerIds = [
    ...sharedPointVenueSymbolLayerIds(pointLayerId),
    ...sharedPointBadgeCircleLayerIds(pointLayerId),
  ];
  for (const layerId of layerIds) {
    if (!map.getLayer?.(layerId)) continue;
    try {
      map.moveLayer(layerId);
    } catch {
      /* concurrent style mutation */
    }
  }
}

function setFloatedVenueLayerSlot(
  map: MapWithStyleSlots,
  layerId: string,
  venueTopSlot: boolean,
): void {
  if (venueTopSlot) {
    setVenueLayerSlotTop(map, layerId);
    return;
  }
  try {
    map.setSlot?.(layerId, null);
  } catch {
    /* non–Mapbox Standard styles */
  }
}

function healCircleLayerAbove3dExtrusions(
  map: MapWithStyleSlots,
  layerId: string,
  options?: SharedPointFloatedVenueHealOptions,
): void {
  if (!map.getLayer?.(layerId) || !map.setPaintProperty) return;
  const venueTopSlot = options?.venueTopSlot ?? true;
  const emissive = options?.circleEmissive ?? true;
  const removePaintProperty = (map as { removePaintProperty?: (id: string, key: string) => void })
    .removePaintProperty;
  try {
    ensureViewportFloatedCircleDepthBasics(map, layerId);
    if (mapSupportsMapbox3dLayerProperties(map)) {
      if (emissive) {
        map.setPaintProperty(layerId, 'circle-emissive-strength', 1);
      } else {
        removePaintProperty?.(layerId, 'circle-emissive-strength');
      }
    }
    setFloatedVenueLayerSlot(map, layerId, venueTopSlot);
  } catch {
    /* mixed layer types */
  }
}

function healSymbolLayerAbove3dExtrusions(
  map: MapWithStyleSlots,
  layerId: string,
  options?: Pick<SharedPointFloatedVenueHealOptions, 'venueTopSlot'>,
): void {
  if (!map.getLayer?.(layerId)) return;
  if (!mapSupportsMapbox3dLayerProperties(map)) return;
  const venueTopSlot = options?.venueTopSlot ?? true;
  try {
    map.setLayoutProperty?.(layerId, 'symbol-z-elevate', true);
    map.setPaintProperty?.(layerId, 'icon-occlusion-opacity', 0);
    setFloatedVenueLayerSlot(map, layerId, venueTopSlot);
  } catch {
    /* not a symbol layer */
  }
}

function healGroundShadowCircleAbove3dTerrain(map: MapWithStyleSlots, layerId: string): void {
  if (!map.getLayer?.(layerId) || !map.setPaintProperty) return;
  if (!mapSupportsMapbox3dLayerProperties(map)) return;
  try {
    map.setPaintProperty(layerId, 'circle-occlusion-opacity', 0);
  } catch {
    /* mixed layer types */
  }
}

function revertGroundShadowCircleFrom3dExtrusions(map: MapWithStyleSlots, layerId: string): void {
  if (!map.getLayer?.(layerId) || !map.setPaintProperty) return;
  if (!mapSupportsMapbox3dLayerProperties(map)) return;
  try {
    map.setPaintProperty(layerId, 'circle-occlusion-opacity', 1);
  } catch {
    /* mixed layer types */
  }
}

function revertBadgeCircleFrom3dExtrusions(map: MapWithStyleSlots, layerId: string): void {
  if (!map.getLayer?.(layerId) || !map.setPaintProperty) return;
  if (!mapSupportsMapbox3dLayerProperties(map)) return;
  try {
    ensureViewportFloatedCircleDepthBasics(map, layerId);
    // Do not set emissive to 0 — Mapbox Standard treats that as unlit for viewport badges.
    const removePaintProperty = (map as { removePaintProperty?: (id: string, key: string) => void })
      .removePaintProperty;
    removePaintProperty?.(layerId, 'circle-emissive-strength');
  } catch {
    /* mixed layer types */
  }
}

function revertSymbolLayerFrom3dExtrusions(map: MapWithStyleSlots, layerId: string): void {
  if (!map.getLayer?.(layerId)) return;
  if (!mapSupportsMapbox3dLayerProperties(map)) return;
  try {
    map.setLayoutProperty?.(layerId, 'symbol-z-elevate', false);
    map.setPaintProperty?.(layerId, 'icon-occlusion-opacity', 0);
  } catch {
    /* not a symbol layer */
  }
}

/** Ground shadows only — floated badges stay in venue/top paint on flat Mapbox Standard. */
function revertSharedPointGroundShadowsFrom3dExtrusions(
  map: MapInstance,
  ids: Pick<SharedPointLayerIds, 'glowLayerId' | 'pointLayerId'>,
): void {
  const mapSlot = map as MapWithStyleSlots;
  const { pointLayerId, glowLayerId } = ids;
  for (const layerId of sharedPointGroundShadowCircleLayerIds(pointLayerId, glowLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    revertGroundShadowCircleFrom3dExtrusions(mapSlot, layerId);
  }
}

function revertSharedPointVenueSymbolsFrom3dElevate(
  map: MapInstance,
  pointLayerId: string,
): void {
  const mapSlot = map as MapWithStyleSlots;
  for (const layerId of sharedPointVenueSymbolLayerIds(pointLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    revertSymbolLayerFrom3dExtrusions(mapSlot, layerId);
  }
}

/** Ground shadow discs — stay in the basemap slot; only depth occlusion changes on 3D terrain. */
function sharedPointGroundShadowCircleLayerIds(
  pointLayerId: string,
  glowLayerId: string,
): readonly string[] {
  return [glowLayerId, `${glowLayerId}-hover`, `${pointLayerId}-selection-shadow`];
}

/** Floating badge circle stack — viewport translate + top slot when draped on terrain. */
function sharedPointBadgeCircleLayerIds(pointLayerId: string): readonly string[] {
  return [
    pointLayerId,
    sharedPointOuterStrokeLayerId(pointLayerId),
    sharedPointGlassLayerId(pointLayerId),
    sharedPointHoverBadgeLayerId(pointLayerId),
    sharedPointHoverBadgeOuterLayerId(pointLayerId),
    sharedPointSelectionBadgeLayerId(pointLayerId),
    sharedPointSelectionBadgeOuterLayerId(pointLayerId),
    sharedPointSelectionRingLayerId(pointLayerId),
  ];
}

function sharedPointVenueSymbolLayerIds(pointLayerId: string): readonly string[] {
  return [
    `${pointLayerId}-badge-icon`,
    `${pointLayerId}-selection-badge-icon`,
    `${pointLayerId}-rounded-outer`,
    `${pointLayerId}-rounded-ring`,
    `${pointLayerId}-rounded-body`,
    `${pointLayerId}-selection-rounded-outer`,
    `${pointLayerId}-selection-rounded-ring`,
    `${pointLayerId}-selection-rounded-body`,
  ];
}

/** Floated place circles + resource symbols — `top` slot on Mapbox Standard; emissive when terrain drapes. */
export function applySharedPointFloatedVenueLayersAboveBasemap(
  map: MapInstance,
  ids: Pick<SharedPointLayerIds, 'pointLayerId'>,
  options?: SharedPointFloatedVenueHealOptions,
): void {
  const mapSlot = map as MapWithStyleSlots;
  const { pointLayerId } = ids;
  const healOptions: SharedPointFloatedVenueHealOptions = {
    venueTopSlot: options?.venueTopSlot ?? true,
    circleEmissive: options?.circleEmissive ?? true,
  };
  for (const layerId of sharedPointBadgeCircleLayerIds(pointLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    healCircleLayerAbove3dExtrusions(mapSlot, layerId, healOptions);
  }
  for (const layerId of sharedPointVenueSymbolLayerIds(pointLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    healSymbolLayerAbove3dExtrusions(mapSlot, layerId, healOptions);
  }
}

/** Venue markers above Corio / Mapbox Standard 3D buildings and `ws-3d-buildings`. */
export function applySharedPointLayersAbove3dExtrusions(
  map: MapInstance,
  ids: Pick<SharedPointLayerIds, 'glowLayerId' | 'pointLayerId'>,
): void {
  syncSharedPointLayersFor3dSurface(map, ids);
}

/**
 * Undo 3D-only heal when terrain and buildings are off.
 * Ground shadows return to full depth testing; place badge circles stay viewport-unoccluded.
 */
export function revertSharedPointLayersFrom3dExtrusions(
  map: MapInstance,
  ids: Pick<SharedPointLayerIds, 'glowLayerId' | 'pointLayerId'>,
): void {
  const mapSlot = map as MapWithStyleSlots;
  const { pointLayerId, glowLayerId } = ids;
  for (const layerId of sharedPointGroundShadowCircleLayerIds(pointLayerId, glowLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    revertGroundShadowCircleFrom3dExtrusions(mapSlot, layerId);
  }
  for (const layerId of sharedPointBadgeCircleLayerIds(pointLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    revertBadgeCircleFrom3dExtrusions(mapSlot, layerId);
  }
  for (const layerId of sharedPointVenueSymbolLayerIds(pointLayerId)) {
    if (!mapSlot.getLayer?.(layerId)) continue;
    revertSymbolLayerFrom3dExtrusions(mapSlot, layerId);
  }
}

/** Keep ground shadows and floated badges correct for terrain, buildings, or flat Standard. */
export function syncSharedPointLayersFor3dSurface(
  map: MapInstance,
  ids: Pick<SharedPointLayerIds, 'glowLayerId' | 'pointLayerId'>,
): void {
  const mapSlot = map as MapWithStyleSlots;
  const terrainDraped = isSharedPointTerrainDraped(map);
  const buildingsMounted = isSharedPoint3dBuildingsMounted(map);
  const { pointLayerId, glowLayerId } = ids;

  if (terrainDraped) {
    for (const layerId of sharedPointGroundShadowCircleLayerIds(pointLayerId, glowLayerId)) {
      if (!mapSlot.getLayer?.(layerId)) continue;
      healGroundShadowCircleAbove3dTerrain(mapSlot, layerId);
    }
  } else {
    revertSharedPointGroundShadowsFrom3dExtrusions(map, ids);
  }

  applySharedPointFloatedVenueLayersAboveBasemap(map, { pointLayerId }, {
    venueTopSlot: terrainDraped,
    circleEmissive: true,
  });
  if (buildingsMounted && !terrainDraped) {
    raiseSharedPointFloatedVenueLayersInLayerStack(mapSlot, pointLayerId);
  }
}

/** @deprecated Use {@link applySharedPointLayersAbove3dExtrusions}. */
export function applySharedPointMarkerPitchAboveExtrusions(
  map: MapInstance,
  pointLayerId: string,
  glowLayerId = `${pointLayerId.replace(/-point$/, '')}-glow`,
): void {
  applySharedPointLayersAbove3dExtrusions(map, { glowLayerId, pointLayerId });
}