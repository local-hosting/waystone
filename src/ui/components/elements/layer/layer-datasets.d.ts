/**
 * ws-layer dataset registry — host app registers mounts via registerLayerDatasetMount() at boot.
 */
import type { LayerDatasetContext, LayerDatasetHandle, LayerDatasetId, LayerDatasetMode, LayerDatasetOptions, LayerDatasetReadyDetail } from '@local-hosting/waystone/core/types/layer-datasets';
export type { LayerDatasetContext, LayerDatasetHandle, LayerDatasetId, LayerDatasetMode, LayerDatasetOptions, LayerDatasetReadyDetail, };
export declare function normalizeLayerDatasetId(value: string | null | undefined): LayerDatasetId | null;
/** @deprecated use normalizeLayerDatasetId */
export declare function resolveLayerDatasetId(value: string | null | undefined): LayerDatasetId | null;
/** @deprecated use normalizeLayerDatasetId */
export declare function isLayerDatasetId(value: string | null | undefined): value is LayerDatasetId;
export declare function parseLayerDatasetSlugs(raw: string | null | undefined): string[] | undefined;
export declare function mountLayerDataset(ctx: LayerDatasetContext): Promise<LayerDatasetHandle | null>;
export declare function unmountLayerDataset(handle: LayerDatasetHandle | null | undefined): void;
export { registerLayerDatasetMount, unregisterLayerDatasetMount, clearLayerDatasetMounts, } from '@local-hosting/waystone/ui/geojson-loader';
