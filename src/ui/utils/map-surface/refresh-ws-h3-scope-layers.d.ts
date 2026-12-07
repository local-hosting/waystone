import { removeEphemeralWsH3LayersFromMap } from './remove-ephemeral-ws-h3-map-layers';
type MapForPrune = Parameters<typeof removeEphemeralWsH3LayersFromMap>[0];
/**
 * Remove stale `ws-h3` MapLibre layers and ask connected `ws-h3` elements to repaint.
 */
export declare function refreshWsH3ScopeLayersInMapHost(mapHost: HTMLElement | null | undefined, map?: MapForPrune): void;
export {};
