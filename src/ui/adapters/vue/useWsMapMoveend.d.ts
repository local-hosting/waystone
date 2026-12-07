import { type Ref } from 'vue';
import type { WsMapMoveEndDetail } from '../../utils/map-semantic-events';
export declare function useWsMapMoveend(containerRef: Ref<HTMLElement | null>, handler: (detail: WsMapMoveEndDetail) => void): void;
