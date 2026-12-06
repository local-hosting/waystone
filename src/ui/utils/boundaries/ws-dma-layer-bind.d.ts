/**
 * Wire CDN JWT + stacking on declarative ws-layer[dataset=dma] maps.
 */
export type WsDmaLayerBindDeps = {
    ensureCdnAccess: () => Promise<boolean>;
    wireJwtOnMap: (wsMap: unknown) => Promise<void>;
    bindLayerStacking: (wsMap: unknown) => void;
    findDmaLayer: (wsMap: unknown) => unknown;
    onCdnReadyEvent: string;
    traceLog?: (stage: string, detail?: Record<string, unknown>) => void;
    warnLog?: (message: string, detail?: Record<string, unknown>) => void;
};
export declare function createWsDmaLayerBinder(deps: WsDmaLayerBindDeps): {
    bindMap: (wsMap: unknown) => Promise<boolean>;
    attach: () => void;
    detach: () => void;
    setBoundMap: (wsMap: unknown) => void;
};
