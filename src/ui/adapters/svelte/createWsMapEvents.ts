import {
  bindWsPointLayerEvents,
  type WsPointEventHandlers,
} from '../../utils/map-events';
import type { WsMapElement } from '../shared/types';

export type CreateWsMapEventsOptions = {
  mapInstance?: () => unknown;
};

/** Bind ws-point-* events; call returned teardown from onDestroy. */
export function createWsMapEvents(
  getMapElement: () => WsMapElement | null,
  handlers: WsPointEventHandlers,
  options: CreateWsMapEventsOptions = {}
): () => void {
  const element = getMapElement();
  if (!element) return () => {};
  return bindWsPointLayerEvents(element, handlers, {
    mapInstance: options.mapInstance?.(),
  });
}
