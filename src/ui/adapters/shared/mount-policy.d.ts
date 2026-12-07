import type { MapMountPolicy, MapMountPolicyOptions } from './types';
/**
 * Intersection + optional scroll-idle gate for deferring ws-map mount.
 * Card-grid mount gate: visible + optional scroll idle + stable delay.
 */
export declare function createMapMountPolicy(options?: MapMountPolicyOptions): MapMountPolicy;
