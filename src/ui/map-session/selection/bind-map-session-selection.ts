import type { MapSelection } from '@local-hosting/waystone/core/map-runtime';
import type { MapSession, MapSessionView } from '@local-hosting/waystone/core/map-session';
import { bindWsPointLayerEvents } from '../../utils/map-surface/map-events';
import {
  coordsFromPointEvent,
  idFromPointEvent,
  kindFromPointEvent,
} from './coords-from-point-event';

export type MapSessionSelectionElement = HTMLElement & {
  setSelectedPoint?: (
    sourceId: string,
    featureId: string | null,
    lngLat?: { lng: number; lat: number } | null,
    idProperties?: string[],
  ) => boolean;
  clearSelectedPoint?: (sourceId?: string) => boolean;
};

export function createMapSessionSelectionView(
  element: MapSessionSelectionElement | null | undefined,
): Pick<MapSessionView, 'applySelection'> {
  return {
    applySelection(selection: MapSelection | null) {
      if (!element) return;
      if (!selection) {
        element.clearSelectedPoint?.();
        return;
      }
      const sourceId =
        typeof selection.properties?.sourceId === 'string'
          ? selection.properties.sourceId
          : 'points';
      const lngLat = selection.coordinates
        ? { lng: selection.coordinates[0], lat: selection.coordinates[1] }
        : null;
      element.setSelectedPoint?.(sourceId, selection.id, lngLat);
    },
  };
}

export function bindMapSessionSelection(
  session: MapSession,
  element: HTMLElement,
): () => void {
  return bindWsPointLayerEvents(element, {
    onHover: (detail) => {
      void session.dispatch({ type: 'selection.hover', id: idFromPointEvent(detail) });
    },
    onHoverEnd: () => {
      void session.dispatch({ type: 'selection.hover', id: null });
    },
    onClick: (detail) => {
      const id = idFromPointEvent(detail);
      if (!id) return;
      const coords = coordsFromPointEvent(detail);
      void session.dispatch({
        type: 'selection.select',
        id,
        kind: kindFromPointEvent(detail),
        coordinates: coords ? [coords.lng, coords.lat] : undefined,
        properties: detail.features?.[0]?.properties,
      });
    },
    onBackgroundClick: () => {
      void session.dispatch({ type: 'selection.clear' });
    },
  });
}
