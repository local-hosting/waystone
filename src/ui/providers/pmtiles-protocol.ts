/**
 * `pmtiles://` protocol registration for MapLibre-based SDKs.
 *
 * Registration is per SDK module: the MapTiler SDK bundles its own MapLibre copy,
 * so a protocol added to `maplibre-gl` does not reach MapTiler maps.
 */

type ProtocolTile = (params: unknown, abortController: AbortController) => Promise<unknown>;

export type PmtilesProtocolHost = {
  addProtocol?: (scheme: string, handler: ProtocolTile) => void;
};

let protocolReady = new WeakMap<PmtilesProtocolHost, Promise<void>>();

export function pmtilesSourceUrl(archiveUrl: string): string {
  const trimmed = archiveUrl.trim();
  if (trimmed.startsWith('pmtiles://')) return trimmed;
  return `pmtiles://${trimmed}`;
}

/**
 * WHATWG URL parsing reads `pmtiles://https://host/x` as host `https` with an empty port and
 * serializes it as `pmtiles://https//host/x`. MapTiler round-trips request URLs that way.
 */
export function repairPmtilesUrl(url: string): string {
  return url.replace(/^pmtiles:\/\/(https?)\/\/(?!\/)/, 'pmtiles://$1://');
}

export function supportsPmtilesProtocol(sdk: unknown): sdk is PmtilesProtocolHost {
  return Boolean(sdk) && typeof (sdk as PmtilesProtocolHost).addProtocol === 'function';
}

function repairedRequest(params: unknown): unknown {
  if (!params || typeof params !== 'object') return params;
  const url = (params as { url?: unknown }).url;
  if (typeof url !== 'string') return params;
  return { ...params, url: repairPmtilesUrl(url) };
}

export async function ensurePmtilesProtocol(sdk: PmtilesProtocolHost): Promise<void> {
  let ready = protocolReady.get(sdk);
  if (!ready) {
    ready = (async () => {
      const { Protocol } = await import('pmtiles');
      const protocol = new Protocol();
      if (typeof sdk.addProtocol !== 'function') {
        throw new Error('addProtocol is unavailable on this map SDK');
      }
      const tile = protocol.tile as ProtocolTile;
      sdk.addProtocol('pmtiles', (params, abortController) =>
        tile(repairedRequest(params), abortController)
      );
    })().catch((error) => {
      protocolReady.delete(sdk);
      throw error;
    });
    protocolReady.set(sdk, ready);
  }
  await ready;
}

/** Test hook — registrations are process-wide. */
export function resetPmtilesProtocolForTests(): void {
  protocolReady = new WeakMap();
}
