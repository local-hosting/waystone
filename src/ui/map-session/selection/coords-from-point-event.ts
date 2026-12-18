import type { WsPointEventDetail } from '../../utils/map-surface/map-events';

export type PointEventCoordinates = {
  lng: number;
  lat: number;
};

export function coordsFromPointEvent(
  detail: WsPointEventDetail,
): PointEventCoordinates | null {
  if (detail.lngLat) {
    return { lng: detail.lngLat.lng, lat: detail.lngLat.lat };
  }
  const raw = detail.features?.[0]?.geometry?.coordinates;
  if (!raw || raw.length < 2) return null;
  const lng = raw[0];
  const lat = raw[1];
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lng, lat };
}

export function idFromPointEvent(detail: WsPointEventDetail): string | null {
  const feature = detail.features?.[0];
  if (feature?.id != null && String(feature.id).length > 0) return String(feature.id);
  const properties = feature?.properties;
  const candidate = properties?.id ?? properties?.slug ?? properties?.featureId;
  if (candidate == null) return null;
  const id = String(candidate);
  return id.length > 0 ? id : null;
}

export function kindFromPointEvent(detail: WsPointEventDetail): string | undefined {
  const kind = detail.features?.[0]?.properties?.kind;
  return typeof kind === 'string' ? kind : undefined;
}
