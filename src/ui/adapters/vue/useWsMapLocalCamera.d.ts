import type { MapLocalPersistScope } from '@local-hosting/waystone/core/contract/offline';
import { type Ref } from 'vue';
import type { WsMapElement } from '../shared/types';
export type UseWsMapLocalCameraOptions = {
    mapId: string;
    mapElement: Ref<WsMapElement | null>;
    isReady: Ref<boolean>;
    persistScope?: MapLocalPersistScope;
    /** When true, applies the last stored frame after the map becomes ready. */
    restoreOnReady?: boolean;
    debounceMs?: number;
};
/** Persist ws-map camera to `MapLocalStore` and optionally restore on ready (same `mapId` across routes). */
export declare function useWsMapLocalCamera(options: UseWsMapLocalCameraOptions): void;
