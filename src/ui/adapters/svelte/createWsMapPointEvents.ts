import type { WsPointEventHandlers } from '../../utils/map-events';
import { bindWsMapPointEventsLifecycle } from '../shared/point-events-lifecycle';

/** Lifecycle-aware ws-point-* binding; teardown from onDestroy. */
export function createWsMapPointEvents(
  getContainer: () => HTMLElement | null,
  handlers: WsPointEventHandlers
): () => void {
  return bindWsMapPointEventsLifecycle(getContainer(), handlers);
}
