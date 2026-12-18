/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import type { MapInstance } from '../../../providers/types';
import { type ThemeName, type Theme } from '../../../utils/theme';
import { type WsMapEventHandler, type WsMapListenEvent } from '../../../utils/map-element-on';
import { MapControlsState } from './map-controls-state';
export declare class MapPublicNav extends MapControlsState {
    getMap(): MapInstance | null;
    /**
     * Embed scale for shared point layers (1 = full size).
     * Enabled with `compact-points` or explicit `point-scale="0.5"`.
     */
    getEmbedPointScale(): number;
    setCenter(lat: number, lng: number): void;
    setZoom(zoom: number): void;
    on<E extends WsMapListenEvent>(event: E, handler: WsMapEventHandler<E>): () => void;
    off<E extends WsMapListenEvent>(event: E, handler: WsMapEventHandler<E>): void;
    getBounds(): unknown;
    getZoom(): number | undefined;
    getCenter(): {
        lng: number;
        lat: number;
    } | undefined;
    jumpTo(lat: number, lng: number, zoom?: number): void;
    flyTo(lat: number, lng: number, zoom?: number): void;
    /**
     * Get the current theme
     */
    getTheme(): Theme;
    /**
     * Get the current theme name
     */
    getThemeName(): ThemeName;
    /**
     * Set the theme by name
     * Updates both the map style and control styling
     */
    setTheme(themeName: ThemeName): void;
    /**
     * Switch providers on the existing map instance without recreating the map.
     */
    setProvider(providerName: string, styleUrl?: string): Promise<boolean>;
    /**
     * Toggle between light and dark themes
     */
    toggleTheme(): ThemeName;
    /**
     * Apply a theme to the map (class-based; map style and event updated)
     */
    protected applyTheme(themeName: ThemeName): void;
    /**
     * Temporarily filter the MapTiler SDK "distant style could not be loaded" message from console.
     * The SDK logs this in its own error handler when a style URL fails to load; we cannot prevent it.
     * Restore is scheduled after 1s and also runs on teardown (_freeze).
     */
    protected _installStyleLoadConsoleFilter(): void;
    protected _restoreStyleLoadConsole(): void;
    /**
     * Update the map's base style for theme switching.
     * Uses the current UI provider's getStyleForTheme so both MapTiler and Mapbox support light/dark.
     *
     * If the style URL fails to load (e.g. invalid/missing API key, network error), the SDK logs
     * "The distant style could not be loaded. Leaving the style as is." and the map keeps the
     * previous style. Ensure MapTiler API key is set (e.g. ws-map api-key or provider config).
     */
    protected updateMapStyle(styleName: string): void;
    /** Theme/style swap — prefer async proxied StyleSpec when the provider can resolve one. */
    protected _updateMapStyleAsync(styleName: string): Promise<void>;
}
