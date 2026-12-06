/**
 * Framework-agnostic shared point layer create/sync orchestration.
 */
import type { FeatureCollection } from 'geojson';
import type { ApplySharedPointPaintOptions, SharedPointLayerIds } from '../paint/shared-point-paint';
export interface SharedPointLayerMap {
    getSource(id: string): {
        setData?(data: unknown): void;
    } | undefined;
    getLayer(id: string): unknown;
    getStyle?(): {
        layers?: Array<{
            id: string;
            source?: string;
        }>;
    } | null;
}
export interface SharedPointWsMap {
    getMap?: () => SharedPointLayerMap | null;
    getAttribute?: (name: string) => string | null;
    whenStyleReady?: (timeoutMs: number) => Promise<void>;
    setAttribute?: (name: string, value: string) => void;
}
export interface SharedPointLayerControllerOptions {
    getWsMap: () => SharedPointWsMap | null;
    ids: SharedPointLayerIds | (() => SharedPointLayerIds);
    promoteId?: string;
    getGeoJson: () => FeatureCollection;
    getPaintConfig: () => ApplySharedPointPaintOptions;
    getPaintFingerprint: () => string;
    glowHoverOpacity?: number | (() => number);
    selectionRingColor?: string | (() => string);
    /** Soft drop shadow under the selected point (raised look). */
    selectionShadowColor?: string | (() => string);
    /** Point outline width so the selection ring clears the stroke. */
    selectionPointStrokeWidth?: number | (() => number);
    ensureMapTilerReady?: () => Promise<void>;
    /** Remove other point sources sharing a prefix on first create. */
    pruneSourcePrefix?: {
        sourcePrefix: string;
        keepSourceId: string;
    } | (() => {
        sourcePrefix: string;
        keepSourceId: string;
    } | undefined);
    onAfterCreate?: (map: SharedPointLayerMap) => void | Promise<void>;
    styleReadyTimeoutMs?: number;
}
export interface SharedPointLayerController {
    updateLayers: () => Promise<void>;
    cleanup: () => void;
    isCreated: () => boolean;
}
export declare function createSharedPointLayerController(options: SharedPointLayerControllerOptions): SharedPointLayerController;
