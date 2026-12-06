import { type Ref } from 'vue';
import type { WsMapElement, WsMapLifecycleHandlers } from '../shared/types';
export type UseWsMapOptions = WsMapLifecycleHandlers;
export type UseWsMapReturn = {
    mapElement: Ref<WsMapElement | null>;
    mapInstance: Ref<unknown>;
    isReady: Ref<boolean>;
    setMapElement: (element: WsMapElement | null) => void;
};
/** Track a declarative ws-map ref: ready state, map instance, lifecycle callbacks. */
export declare function useWsMap(elementRef?: Ref<WsMapElement | null | undefined>, options?: UseWsMapOptions): UseWsMapReturn;
