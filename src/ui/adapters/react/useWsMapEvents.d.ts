import { type WsPointEventHandlers } from '../../utils/map-events';
import type { WsMapElement } from '../shared/types';
export type UseWsMapEventsOptions = {
    mapInstance?: unknown;
};
/** Bind ws-point-* events on a ws-map element with automatic cleanup. */
export declare function useWsMapEvents(mapElement: WsMapElement | null, handlers: WsPointEventHandlers, options?: UseWsMapEventsOptions): void;
