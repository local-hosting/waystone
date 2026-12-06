/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { BaseElement } from '../../base-element';
import { type Theme } from '../../../utils/theme';
export declare class MapBase extends BaseElement {
    static observedAttributes: string[];
    protected _controlsVisible: boolean;
    protected _mouseEnterHandler: (() => void) | null;
    protected _mouseLeaveHandler: (() => void) | null;
    protected _isFrozen: boolean;
    protected _isUnfreezing: boolean;
    protected _freezeInFlight: Promise<void> | null;
    protected _initializeInFlight: Promise<void> | null;
    protected _lastInitSkipReason: string | null;
    protected _detachedFreezeTimer: ReturnType<typeof setTimeout> | null;
    protected _isInitializing: boolean;
    protected _frozenContainerStyle: {
        display?: string;
        visibility?: string;
    } | null;
    protected _mapCanvas: HTMLCanvasElement | null;
    protected _currentTheme: Theme;
    protected _systemThemeMediaQuery: MediaQueryList | null;
    protected _systemThemeHandler: ((e: MediaQueryListEvent) => void) | null;
    protected _usingSystemTheme: boolean;
    protected _urlSyncEnabled: boolean;
    protected _urlSyncDebounceTimer: ReturnType<typeof setTimeout> | null;
    protected _hashChangeHandler: (() => void) | null;
    protected _mapMoveEndHandler: (() => void) | null;
    protected _semanticEventsCleanup: (() => void) | null;
    protected _isUpdatingFromUrl: boolean;
    protected _childObserver: MutationObserver | null;
    protected _trackedChildren: Map<string, Set<HTMLElement>>;
    /** Restore timeout and original console methods after style-load (MapTiler SDK message suppression). */
    protected _styleLoadConsoleRestoreTimeout: ReturnType<typeof setTimeout> | null;
    protected _styleLoadOriginalWarn: typeof console.warn | null;
    protected _styleLoadOriginalError: typeof console.error | null;
    /** Handler for styleimagemissing so we can remove it before map.remove() */
    protected _styleImageMissingHandler: ((e: {
        id: string;
    }) => void) | null;
    /** Window error handler to suppress MapTiler "unknown feature value" (thrown async during coalesceChanges/render) */
    protected _maptilerErrorHandler: ((event: ErrorEvent) => void) | null;
    /** Terrain: zoom handler for toggling 3D terrain; removed in removeAllMapListeners */
    protected _terrainZoomHandler: (() => void) | null;
    /** Buildings: zoom handler for toggling 3D buildings; removed in removeAllMapListeners */
    protected _buildingsZoomHandler: (() => void) | null;
    /** Hillshade: update handler for toggling hand-drawn hillshade overlay; removed in removeAllMapListeners */
    protected _hillshadeUpdateHandler: (() => void) | null;
    /** Bearing clamp: moveend handler to keep map mostly upright; removed in removeAllMapListeners */
    protected _bearingClampHandler: (() => void) | null;
    /** One-shot timeout: when placeholder shows Loading/Restoring, fire ws-map-stuck if still not ready after this ms */
    protected _stuckCheckTimer: ReturnType<typeof setTimeout> | null;
    protected static readonly STUCK_PLACEHOLDER_MS = 10000;
    /** True when this element's map instance is counted toward the page WebGL budget. */
    protected _registeredForWebGLBudget: boolean;
    /** True after map has fired 'idle' (tiles painted). Used by map-collection for status. */
    hasPainted: boolean;
    /** Bounded fallback timeout for provider style-load events; cleared on teardown/freeze/load. */
    protected _styleLoadFallbackTimeout: number | null;
    protected clearStyleLoadPoll(): void;
    constructor();
}
