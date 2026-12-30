export type MapboxGlRuntime = {
    Map: new (...args: unknown[]) => unknown;
    NavigationControl?: new (...args: unknown[]) => unknown;
    ScaleControl?: new (...args: unknown[]) => unknown;
    FullscreenControl?: new (...args: unknown[]) => unknown;
    GeolocateControl?: new (...args: unknown[]) => unknown;
    Marker?: new (...args: unknown[]) => unknown;
    Popup?: new (...args: unknown[]) => unknown;
    accessToken?: string;
    setWorkerUrl?: (url: string) => void;
    getWorkerUrl?: () => string;
};
export type MapboxWorkerLocation = {
    moduleUrl: string;
    baseUrl?: string;
    workerUrl?: string;
};
/** Normalize Vite/Rollup/CJS interop shapes from `import('mapbox-gl')`. */
export declare function resolveMapboxGlRuntime(imported: unknown): MapboxGlRuntime;
export declare function resolveMapboxWorkerUrl(input: MapboxWorkerLocation): string;
export declare function loadMapboxModule(options?: { workerUrl?: string }): Promise<MapboxGlRuntime>;
export declare function pointMapboxWorker(mod: unknown, options?: { workerUrl?: string }): void;
