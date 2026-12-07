import type { WsMapElement, WsMapLifecycleHandlers } from '../shared/types';
export type UseWsMapOptions = WsMapLifecycleHandlers;
export type UseWsMapReturn = {
    mapElement: WsMapElement | null;
    mapInstance: unknown;
    isReady: boolean;
    setMapElement: (element: WsMapElement | null) => void;
};
/** Track a ws-map element via callback ref. */
export declare function useWsMap(options?: UseWsMapOptions): UseWsMapReturn;
