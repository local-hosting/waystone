import type { WsMapElement, WsMapLifecycleHandlers } from '../shared/types';
export type CreateWsMapOptions = WsMapLifecycleHandlers;
export type WsMapState = {
    mapElement: WsMapElement | null;
    mapInstance: unknown;
    isReady: boolean;
};
/** Svelte-friendly ws-map state with store-compatible subscribe(). */
export declare function createWsMap(options?: CreateWsMapOptions): {
    subscribe: (subscriber: import("./subscribe").Subscriber<WsMapState>) => () => void;
    get: () => WsMapState;
    setMapElement: (element: WsMapElement | null) => void;
    destroy: () => void;
};
