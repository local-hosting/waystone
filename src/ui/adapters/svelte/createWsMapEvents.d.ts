import { type WsPointEventHandlers } from '../../utils/map-events';
import type { WsMapElement } from '../shared/types';
export type CreateWsMapEventsOptions = {
    mapInstance?: () => unknown;
};
/** Bind ws-point-* events; call returned teardown from onDestroy. */
export declare function createWsMapEvents(getMapElement: () => WsMapElement | null, handlers: WsPointEventHandlers, options?: CreateWsMapEventsOptions): () => void;
