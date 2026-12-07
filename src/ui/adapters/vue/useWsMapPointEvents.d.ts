import { type Ref } from 'vue';
import type { WsPointEventHandlers } from '../../utils/map-events';
/** Lifecycle-aware ws-point-* binding for maps inside a container (pool-safe). */
export declare function useWsMapPointEvents(containerRef: Ref<HTMLElement | null>, handlers: WsPointEventHandlers): void;
