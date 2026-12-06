import type { MapMountPolicyOptions } from '../shared/types';
export type WsMapMountState = {
    shouldMount: boolean;
    isVisible: boolean;
    isScrollIdle: boolean;
};
export type CreateWsMapMountOptions = MapMountPolicyOptions;
/** Svelte-friendly mount policy with store-compatible subscribe(). */
export declare function createWsMapMount(options?: CreateWsMapMountOptions): {
    subscribe: (subscriber: import("./subscribe").Subscriber<WsMapMountState>) => () => void;
    get: () => WsMapMountState;
    start(container: HTMLElement): void;
    stop(): void;
    forceMount(): void;
    requestRemount(): void;
    destroy(): void;
};
