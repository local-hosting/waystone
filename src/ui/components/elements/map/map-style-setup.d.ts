/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { parseUrlHashState as parseUrlHashStateFn } from './surface/map-url-sync';
import { MapConnectedInit } from './map-connected-init';
export declare class MapStyleSetup extends MapConnectedInit {
    protected mapRenderProviderName(): string;
    protected ensureValidMapStyleAfterLoad(): void;
    protected checkAndUpdateStyle(): void;
    protected setupStyleImageMissingHandler(): void;
    /** Tier D — prefetch offline tiles when host configured `MapOfflineContextLoader`. */
    protected scheduleOfflinePrefetchOnContextLoad(): Promise<void>;
    /**
     * Show placeholder if map is not initialized
     * The placeholder is a child of the ws-map element itself
     */
    protected showPlaceholderIfNeeded(): void;
    /**
     * Show placeholder (public method for map collection).
     * Uses attribute `placeholder-message` when no message is passed (e.g. "Loading map..." when data was prefetched).
     */
    showPlaceholder(message?: string): void;
    /** Start one-shot stuck timer when showing Loading map.../Restoring...; cleared when placeholder hides or map ready */
    protected _startStuckCheckIfLoading(message: string): void;
    protected _clearStuckCheck(): void;
    /**
     * Hide placeholder when map is ready (public method for map collection)
     */
    hidePlaceholder(): void;
    /**
     * Check if map has a placeholder
     */
    hasPlaceholder(): boolean;
    /**
     * Placeholder message (for collection status/health checks). Returns '' if no placeholder.
     */
    getPlaceholderMessage(): string;
    /**
     * Set up hide attribution behavior
     * Attribution is hidden by default unless `show-attribution` is present
     */
    protected setupHideAttribution(): void;
    /**
     * Resolve theme chrome before first placeholder paint.
     * Explicit `theme` wins; otherwise follow the browser (`prefers-color-scheme`).
     */
    protected applyThemeChromeBeforePaint(): void;
    /**
     * Sync theme class to element: ws-theme-light or ws-theme-dark.
     * Explicit `theme` attr wins; otherwise browser preference (or active system theme).
     */
    protected syncThemeClass(): void;
    /** Recolor stock basemap layers from the active named scheme. */
    protected applySchemeBasemapPaint(): void;
    /** Keep map chrome visible without click-to-select (`controls-always`). */
    protected syncControlsAlwaysClass(): void;
    /**
     * Set up listener for system theme changes (prefers-color-scheme).
     * Only active when no explicit theme attribute is set.
     */
    protected setupSystemThemeListener(): void;
    /**
     * Clean up system theme listener.
     */
    protected cleanupSystemThemeListener(): void;
    /**
     * Inject CSS for theme-aware controls (once per document).
     * Injected stylesheet includes :root + @media (prefers-color-scheme: dark) and
     * ws-map.ws-theme-light / ws-map.ws-theme-dark; theme class syncs to element when theme attr set.
     */
    protected injectControlThemeStyles(): void;
    /**
     * Set up auto-hide controls behavior
     * When enabled, controls are hidden until the user hovers/focuses the map
     */
    protected setupAutoHideControls(): void;
    /**
     * Clean up auto-hide event listeners
     */
    protected cleanupAutoHideControls(): void;
    protected parseUrlHashState(): ReturnType<typeof parseUrlHashStateFn>;
    /**
     * Update URL hash with current map state
     * Uses debouncing to avoid excessive URL updates during panning
     */
    protected updateUrlHash(): void;
    protected applyUrlHashState(): void;
    /**
     * Clamp bearing on moveend so the map stays mostly upright (e.g. ±30°).
     * Parses max-bearing attribute (default 30); set to 0 to disable.
     * Parses bearing-clamp-max-zoom attribute; above this zoom, clamping is disabled
     * (allowing free rotation at street level).
     */
    protected setupBearingClamp(): void;
    protected cleanupBearingClamp(): void;
    protected setupSemanticMapEvents(): void;
    protected cleanupSemanticMapEvents(): void;
    /**
     * Set up URL hash synchronization
     * Called when map is ready and sync-url attribute is present
     */
    protected setupUrlSync(): void;
    /**
     * Remove all listeners from the map instance so no handler runs after map.remove().
     * Call before map.remove() in _freeze to avoid getLayer/queryRenderedFeatures on a destroyed map.
     */
    protected removeAllMapListeners(): void;
    /** True when a boolean map overlay attribute is enabled (present and not "false"/"0"). */
    protected isMapOverlayEnabled(name: string): boolean;
    protected setupTerrain(): void;
    protected cleanupTerrain(): void;
    protected setup3DBuildings(): void;
    protected cleanup3DBuildings(): void;
    protected setupHillshade(): void;
    protected cleanupHillshade(): void;
    /**
     * Clean up URL hash synchronization
     */
    protected cleanupUrlSync(): void;
}
