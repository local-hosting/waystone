/**
 * Waystone Point Layer Component
 *
 * Shared point layer with optional glow behind. One source, one point layer, one optional glow layer.
 * Use with explicit setData(geojson) or with child gk-point elements (call syncFromChildren() to build data from them).
 *
 * Layer order: glow behind, point on top (managed inside this element).
 *
 * Events (when interactive): gk-layer-click, gk-layer-mouseenter, gk-layer-mouseleave
 * (same detail shape as gk-layer; layerId/sourceId refer to the point layer/source).
 */
import { MapChildElement } from '../../map-child-element';
export interface PointLayerOptions {
    sourceId: string;
    pointLayerId: string;
    glowLayerId: string;
    promoteId?: string;
    /** Initial or explicit data; can also use setData() or syncFromChildren(). */
    data?: GeoJSON.FeatureCollection | GeoJSON.Feature | GeoJSON.Geometry;
    pointPaint?: Record<string, unknown>;
    /** When set, a glow layer is added behind the point layer. */
    glowPaint?: Record<string, unknown>;
    interactive?: boolean;
    hoverState?: boolean;
    cursor?: string;
    /** Layer IDs to include in hit test (e.g. [glowLayerId] for larger hover area). */
    hitLayers?: string[];
}
export declare class PointLayerElement extends MapChildElement {
    static get tagName(): string;
    private _sourceId?;
    private _pointLayerId?;
    private _glowLayerId?;
    private _promoteId;
    private _data?;
    private _pointPaint?;
    private _glowPaint?;
    private _interactive;
    private _hoverState;
    private _cursor;
    private _hitLayers?;
    private _ownSource;
    private _clickHandler;
    private _mouseMoveHandler;
    private _mouseLeaveHandler;
    private _hoveredFeatureId;
    private _currentHoveredFeatureId;
    private _unloadHandler;
    constructor();
    protected applyCreateOptions(options: PointLayerOptions): void;
    private _childrenSyncHandler;
    connectedCallback(): Promise<void>;
    disconnectedCallback(): void;
    protected onMapReady(): Promise<void>;
    protected onStyleLoad(): void;
    private get sourceId();
    private get pointLayerId();
    private get glowLayerId();
    private get promoteId();
    private get queryLayers();
    private addLayers;
    private removeLayers;
    private setupInteractions;
    private removeInteractions;
    setData(data: GeoJSON.FeatureCollection | GeoJSON.Feature | GeoJSON.Geometry): void;
    setPointPaintProperty(name: string, value: unknown): void;
    setGlowPaintProperty(name: string, value: unknown): void;
    /**
     * Build GeoJSON from child gk-point elements and set as source data.
     * Call after adding/removing/updating gk-point children.
     */
    syncFromChildren(): void;
    static create(options: PointLayerOptions): PointLayerElement;
}
