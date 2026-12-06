import { type MapWithStyle } from './layer-stack';
import type { SharedPointLayerIds } from '../paint/shared-point-paint';
type WsMapLike = HTMLElement & {
    getMap?: () => MapWithStyle;
};
export type BindWsVenueLayerStackingOptions = {
    venueMarketSlug?: string;
    dmaDataset?: string;
};
export declare function restackVenueLayersAboveDmaFill(map: MapWithStyle, ids: SharedPointLayerIds, dataset?: string): void;
export declare function restackVenueLayersForMarket(map: MapWithStyle, marketSlug: string, dmaDataset?: string): void;
/** Keep venue points above DMA fill; re-run on ws-layer-ready. */
export declare function bindWsVenueLayerStacking(wsMap: WsMapLike, options?: BindWsVenueLayerStackingOptions): () => void;
export {};
