import {
  datasetFillLayerId,
  stackWsOutlineLayersAboveDatasetFill,
  stackLayersAboveAnchor,
  type MapWithStyle,
} from './layer-stack';
import type { SharedPointLayerIds } from '../paint/shared-point-paint';

function dmaLineLayerId(dataset: string): string {
  return `ws-dataset-${dataset}-line`;
}

type WsMapLike = HTMLElement & { getMap?: () => MapWithStyle };

export type BindWsVenueLayerStackingOptions = {
  venueMarketSlug?: string;
  dmaDataset?: string;
};

export function restackVenueLayersAboveDmaFill(
  map: MapWithStyle,
  ids: SharedPointLayerIds,
  dataset = 'dma'
): void {
  const fillLayerId = datasetFillLayerId(dataset);
  const lineLayerId = dmaLineLayerId(dataset);
  stackWsOutlineLayersAboveDatasetFill(map, fillLayerId);
  if (map.getLayer?.(lineLayerId)) {
    stackLayersAboveAnchor(map, [lineLayerId], fillLayerId);
  }
  const venueAnchor = map.getLayer?.(lineLayerId) ? lineLayerId : fillLayerId;
  stackLayersAboveAnchor(map, [ids.glowLayerId, ids.pointLayerId], venueAnchor);
}

export function restackVenueLayersForMarket(
  map: MapWithStyle,
  marketSlug: string,
  dmaDataset = 'dma'
): void {
  restackVenueLayersAboveDmaFill(
    map,
    {
      sourceId: `venues-${marketSlug}`,
      glowLayerId: `${marketSlug}-venue-glow`,
      pointLayerId: `${marketSlug}-venue-points`,
    },
    dmaDataset
  );
}

/** Keep venue points above DMA fill; re-run on ws-layer-ready. */
export function bindWsVenueLayerStacking(
  wsMap: WsMapLike,
  options: BindWsVenueLayerStackingOptions = {}
): () => void {
  const marketSlug = options.venueMarketSlug ?? 'hero';
  const dmaDataset = options.dmaDataset ?? 'dma';

  const restack = (): void => {
    const map = wsMap.getMap?.();
    if (!map) return;
    restackVenueLayersForMarket(map, marketSlug, dmaDataset);
  };

  wsMap.addEventListener('ws-layer-ready', restack);
  restack();

  return () => wsMap.removeEventListener('ws-layer-ready', restack);
}
