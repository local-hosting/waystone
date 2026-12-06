type MapStyleLayer = {
    id: string;
    source?: string;
};
type MapWithStyle = {
    getStyle?: () => {
        layers?: MapStyleLayer[];
        sources?: Record<string, unknown>;
    } | null | undefined;
    getLayer?: (id: string) => unknown;
    getSource?: (id: string) => unknown;
    removeLayer?: (id: string) => void;
    removeSource?: (id: string) => void;
};
/** Drop orphan `ws-h3` preview layers (e.g. after route remount or GPU pause). */
export declare function removeEphemeralWsH3LayersFromMap(map: MapWithStyle | null | undefined): void;
export {};
