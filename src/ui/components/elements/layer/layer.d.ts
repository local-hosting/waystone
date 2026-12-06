/**
 * Waystone Layer Component
 *
 * Generic MapLibre layer component for rendering GeoJSON features.
 * Supports all layer types (circle, fill, line, symbol, etc.) with
 * data-driven styling via paint/layout expressions.
 *
 * Multiple gk-layer elements can share the same source-id for efficiency.
 *
 * Interactive features:
 * - Set `interactive` to enable click/hover events
 * - Set `hover-state` to auto-manage feature-state for hover effects
 * - Set `cursor` to change cursor on hover (default: 'pointer' when interactive)
 *
 * Events emitted when interactive:
 * - `gk-layer-click`: { feature, lngLat, layerId, sourceId, originalEvent }
 * - `gk-layer-mouseenter`: { feature, lngLat, layerId, sourceId }
 * - `gk-layer-mouseleave`: { layerId, sourceId }
 *
 * Usage:
 * <gk-layer
 *   source-id="points"
 *   layer-id="site-points"
 *   type="circle"
 *   interactive
 *   hover-state
 *   :data="geojson"
 *   :paint="{ 'circle-color': ['get', 'color'], 'circle-radius': 6 }"
 * />
 *
 * Dataset mode (app registers mounts at bootstrap):
 * <gk-layer dataset="my-layer" mode="viewport" interactive />
 *
 * Vue / `:dataset` bindings conflict with HTMLElement.dataset — use layer-dataset instead:
 * <gk-layer layer-dataset="my-layer" mode="viewport" interactive />
 *
 * Auth headers: set getRequestInit on the element in JS (not in markup).
 */
import { MapChildElement } from '../../map-child-element';
export type { LayerClickEventDetail, LayerMouseEnterEventDetail, LayerMouseLeaveEventDetail, } from './layer-interactions';
import { type LayerDatasetId, type LayerDatasetReadyDetail } from './layer-datasets';
export type LayerType = 'circle' | 'fill' | 'line' | 'symbol' | 'raster' | 'fill-extrusion' | 'heatmap' | 'hillshade';
export interface LayerOptions {
    /** Unique source identifier. Multiple layers can share the same source. */
    sourceId: string;
    /** Unique layer identifier */
    layerId: string;
    /** MapLibre layer type */
    type: LayerType;
    /** GeoJSON data (only needed for first layer using this source) */
    data?: GeoJSON.FeatureCollection | GeoJSON.Feature | GeoJSON.Geometry;
    /** MapLibre paint properties */
    paint?: Record<string, unknown>;
    /** MapLibre layout properties */
    layout?: Record<string, unknown>;
    /** Layer filter expression */
    filter?: unknown[];
    /** Insert layer before this layer ID (for z-ordering) */
    beforeLayerId?: string;
    /** Feature ID property name for feature-state (default: 'id') */
    promoteId?: string;
    /** Minimum zoom level */
    minzoom?: number;
    /** Maximum zoom level */
    maxzoom?: number;
    /** Enable click/hover events (emits gk-layer-click, gk-layer-mouseenter, gk-layer-mouseleave) */
    interactive?: boolean;
    /** Auto-manage feature-state for hover effects (requires promoteId to work) */
    hoverState?: boolean;
    /** Cursor to show on hover when interactive (default: 'pointer') */
    cursor?: string;
    /** Additional layers to include when querying features on click (for hit areas) */
    hitLayers?: string[];
}
/** Event detail for gk-layer-ready (dataset mode) */
export type LayerReadyEventDetail = LayerDatasetReadyDetail;
export declare class LayerElement extends MapChildElement {
    static observedAttributes: string[];
    getRequestInit?: () => RequestInit;
    private _sourceId?;
    private _layerId?;
    private _type?;
    private _data?;
    private _paint?;
    private _layout?;
    private _filter?;
    private _beforeLayerId?;
    private _promoteId?;
    private _minzoom?;
    private _maxzoom?;
    private _interactive?;
    private _hoverState?;
    private _cursor?;
    private _hitLayers?;
    private _datasetHandle;
    private _datasetMountGeneration;
    private _deferredZoomUnsub;
    private _ownSource;
    private _interactionState;
    private _removeInteractions;
    constructor();
    protected applyCreateOptions(options: LayerOptions): void;
    connectedCallback(): Promise<void>;
    protected onMapReady(): Promise<void>;
    protected onMapUnload(): void;
    /** Re-add layer after map style change (e.g. theme toggle). */
    protected onStyleLoad(): void;
    private mapZoom;
    private clearDeferredZoomMount;
    private scheduleDatasetMount;
    get datasetId(): LayerDatasetId | null;
    get sourceId(): string;
    get layerId(): string;
    get layerType(): LayerType;
    get beforeLayerId(): string | undefined;
    get promoteId(): string;
    get minzoom(): number | undefined;
    set minzoom(value: number | string | null | undefined);
    get maxzoom(): number | undefined;
    set maxzoom(value: number | string | null | undefined);
    get interactive(): boolean;
    set interactive(value: boolean | string | null | undefined);
    get hoverState(): boolean;
    get cursor(): string;
    /** Get layers to query for features (includes hit layers if specified) */
    private get queryLayers();
    private buildDatasetOptions;
    private dispatchDatasetReady;
    /** Re-fetch and redraw registered dataset layers. */
    reloadDataset(): Promise<void>;
    private mountDatasetLayer;
    private removeDatasetLayer;
    private applyDatasetOptionPatch;
    private addLayer;
    /**
     * Strip null/undefined from layout or paint so MapTiler coalesceChanges does not throw.
     */
    private _sanitizeLayoutOrPaint;
    private findBeforeLayerId;
    private removeLayer;
    private setupInteractions;
    private removeInteractions;
    /**
     * Update the source data
     */
    setData(data: GeoJSON.FeatureCollection | GeoJSON.Feature | GeoJSON.Geometry): void;
    /**
     * Update a paint property
     */
    setPaintProperty(name: string, value: unknown): void;
    /**
     * Update a layout property
     */
    setLayoutProperty(name: string, value: unknown): void;
    /**
     * Update the layer filter
     */
    setFilter(filter: unknown[] | null): void;
    /**
     * Set feature state (for hover/selection effects)
     */
    setFeatureState(featureId: string | number, state: Record<string, unknown>): void;
    /**
     * Remove feature state
     */
    removeFeatureState(featureId?: string | number): void;
    /**
     * Show the layer
     */
    show(): void;
    /**
     * Hide the layer
     */
    hide(): void;
    /**
     * Check if layer is visible
     */
    isVisible(): boolean;
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void;
    disconnectedCallback(): void;
    /**
     * Factory method to create and configure a layer element
     */
    static create(options: LayerOptions): LayerElement;
}
