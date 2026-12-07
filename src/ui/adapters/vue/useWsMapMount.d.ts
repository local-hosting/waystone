import { type Ref } from 'vue';
import type { MapMountPolicyOptions } from '../shared/types';
export type UseWsMapMountOptions = MapMountPolicyOptions & {
    /** App-wide scroll idle ref from a host scroll gate composable. */
    scrollIdleRef?: Ref<boolean>;
};
/** Defer ws-map mount until visible (and optionally scroll-idle). */
export declare function useWsMapMount(containerRef: Ref<HTMLElement | null>, options?: UseWsMapMountOptions): {
    shouldMount: Ref<boolean, boolean>;
    isVisible: Ref<boolean, boolean>;
    isScrollIdle: Ref<boolean, boolean>;
    forceMount: () => void;
    requestRemount: () => void;
};
