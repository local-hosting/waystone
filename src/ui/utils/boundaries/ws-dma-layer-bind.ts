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

export function createWsDmaLayerBinder(deps: WsDmaLayerBindDeps) {
  let boundMap: unknown = null;

  async function bindMap(wsMap: unknown): Promise<boolean> {
    boundMap = wsMap;
    deps.traceLog?.('ws dma bind start');

    const cdnAccess = await deps.ensureCdnAccess();
    if (!cdnAccess) {
      deps.warnLog?.('ws dma bind: CDN access unavailable', {
        hint: 'check cdn identity token wiring',
      });
      return false;
    }

    await deps.wireJwtOnMap(wsMap);
    deps.bindLayerStacking(wsMap);
    const loaded = !!deps.findDmaLayer(wsMap);
    deps.traceLog?.('ws dma bind complete', { loaded });
    return loaded;
  }

  const onCdnReady = () => {
    if (!boundMap) return;
    void bindMap(boundMap);
  };

  function attach(): void {
    document.addEventListener(deps.onCdnReadyEvent, onCdnReady);
  }

  function detach(): void {
    document.removeEventListener(deps.onCdnReadyEvent, onCdnReady);
    boundMap = null;
  }

  return { bindMap, attach, detach, setBoundMap: (wsMap: unknown) => { boundMap = wsMap; } };
}
