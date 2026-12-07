import { type ComputedRef, type Ref } from 'vue';
import type { WsMapElement } from '../shared/types';
/** Keep ws-map map-style attribute in sync with a reactive style id/url. */
export declare function useWsMapStyle(mapElement: Ref<WsMapElement | null>, mapStyle: Ref<string> | ComputedRef<string>): void;
