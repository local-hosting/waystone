import type { MapMountPolicyOptions } from '../shared/types';
export type UseWsMapMountOptions = MapMountPolicyOptions & {
    /** App-wide scroll idle from useWsScrollIdle(). */
    isScrollIdle?: boolean;
};
/** Defer ws-map mount until visible (and optionally scroll-idle). */
export declare function useWsMapMount(container: HTMLElement | null, options?: UseWsMapMountOptions): {
    shouldMount: boolean;
    isVisible: boolean;
    isScrollIdle: boolean;
    forceMount: () => void | undefined;
    requestRemount: () => void;
};
