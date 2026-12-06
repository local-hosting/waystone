import type { MapRuntime } from '@local-hosting/waystone/core/map-runtime';
import type { BaseUIProvider, MapInstance, MapOptions, UIProviderConfig } from './providers/types';
export type MountWaystoneMapOptions = {
    runtime: MapRuntime;
    providerId: string;
    container: HTMLElement;
    provider?: BaseUIProvider;
    config?: UIProviderConfig;
    mapOptions?: Partial<MapOptions>;
};
export type MountedWaystoneMap = {
    runtime: MapRuntime;
    providerId: () => string;
    getMap: () => MapInstance | null;
    switchProvider: (providerId: string, provider?: BaseUIProvider, config?: UIProviderConfig) => Promise<void>;
    destroy: () => void;
};
export declare function mountWaystoneMap(options: MountWaystoneMapOptions): Promise<MountedWaystoneMap>;
