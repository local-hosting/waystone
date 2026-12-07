import { removeEphemeralWsH3LayersFromMap } from './remove-ephemeral-ws-h3-map-layers';

type WsH3RefreshTarget = HTMLElement & { refreshScopeLayers?: () => void };

type MapForPrune = Parameters<typeof removeEphemeralWsH3LayersFromMap>[0];

/**
 * Remove stale `ws-h3` MapLibre layers and ask connected `ws-h3` elements to repaint.
 */
export function refreshWsH3ScopeLayersInMapHost(
  mapHost: HTMLElement | null | undefined,
  map?: MapForPrune,
): void {
  if (map) removeEphemeralWsH3LayersFromMap(map);
  if (!mapHost) return;
  mapHost.querySelectorAll('ws-h3').forEach((node) => {
    (node as WsH3RefreshTarget).refreshScopeLayers?.();
  });
}