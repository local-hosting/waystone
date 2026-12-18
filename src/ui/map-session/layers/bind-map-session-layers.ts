import type { MapSession, MapSessionView } from '@local-hosting/waystone/core/map-session';

export type MapSessionLayerMap = {
  setLayoutProperty?: (layerId: string, name: string, value: unknown) => void;
  getLayer?: (layerId: string) => unknown;
};

export type MapSessionLayerElement = {
  setLayerVisibility?: (layerId: string, visible: boolean) => void;
  setAttribute?: (name: string, value: string) => void;
};

export function createMapSessionLayerView(
  map: MapSessionLayerMap,
  element?: MapSessionLayerElement | null,
): Pick<MapSessionView, 'applyLayerVisibility' | 'applyTheme'> {
  return {
    applyLayerVisibility(id, visible) {
      if (element?.setLayerVisibility) {
        element.setLayerVisibility(id, visible);
        return;
      }
      try {
        if (map.getLayer && !map.getLayer(id)) return;
        map.setLayoutProperty?.(id, 'visibility', visible ? 'visible' : 'none');
      } catch {
        // Style may be mid-swap.
      }
    },
    applyTheme(theme) {
      element?.setAttribute?.('theme', theme);
    },
  };
}

export function bindMapSessionLayers(
  session: MapSession,
  map: MapSessionLayerMap,
  element?: MapSessionLayerElement | null,
): () => void {
  const view = createMapSessionLayerView(map, element);
  const apply = (): void => {
    const { layers, theme } = session.getState();
    for (const layer of Object.values(layers)) {
      view.applyLayerVisibility?.(layer.id, layer.visible);
    }
    view.applyTheme?.(theme);
  };
  apply();
  return session.subscribe(() => apply());
}
