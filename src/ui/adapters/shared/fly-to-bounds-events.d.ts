import type { Bounds } from '@local-hosting/waystone/core/types';
export declare const WS_FLY_TO_BOUNDS_EVENT = "ws-fly-to-bounds";
export type WsFlyToBoundsDetail = {
    /** Target map/card id (e.g. market slug). Omit to broadcast. */
    sourceId?: string;
    bounds: Bounds;
    market?: string;
};
export declare function dispatchWsFlyToBounds(detail: WsFlyToBoundsDetail): void;
/** Listen for fly-to requests scoped to a map container source id. */
export declare function bindWsFlyToBounds(sourceId: string | undefined, onFly: (detail: WsFlyToBoundsDetail) => void): () => void;
