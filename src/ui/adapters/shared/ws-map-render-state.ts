import type { WsMapElement } from './types';
import { readMapStyleLoaded } from '../../utils/map-surface/map-style-document';

export function getWsMapInstance(element: WsMapElement | null | undefined): unknown {
  try {
    return element?.getMap?.() ?? null;
  } catch {
    return null;
  }
}

/** True when map style loaded or canvas is present (ready watchdog / stuck recovery). */
export function isWsMapRenderable(
  element: WsMapElement,
  map: unknown
): { styleLoaded: boolean; hasCanvas: boolean; ready: boolean } {
  const hasCanvas = Boolean(element.querySelector('canvas'));
  const styleLoaded = Boolean(map && readMapStyleLoaded(map as never));
  return { styleLoaded, hasCanvas, ready: Boolean(map && (styleLoaded || hasCanvas)) };
}
