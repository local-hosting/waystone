/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */

import { resolveSharedPointLayerIdForSource } from '../../../utils/shared-point-heal';
import { BaseElement } from '../../base-element';
import {
  registerUIProvider,
  getProviderByName,
  getUIProviderByName,
} from '../../../providers/registry';
import type { PointElement } from '../point/point';
import type { PolygonElement } from '../polygon';
import { type IsochroneElement } from '../isochrone/isochrone';
import type { MapInstance } from '../../../providers/types';
import {
  type ThemeName,
  type Theme,
  getTheme,
  isValidTheme,
  injectThemeStyles,
  darkTheme,
  getSystemTheme,
  getSystemThemeMediaQuery,
  toggleThemeName,
} from '../../../utils/theme';
import { consoleArgsMessage } from '../../../utils/console-args-message';
import { debug } from '../../../utils/logger';
import {
  STUCK_PLACEHOLDER_MS as STUCK_MS,
  createPlaceholderContent as createPlaceholderContentFn,
  MAP_PLACEHOLDER_STYLE,
  getPlaceholderSelector,
} from './style/map-placeholder';
import { resolveInitialMapStyle } from './style/resolve-initial-map-style';
import {
  setMapStyleOnceReady,
  styleWithPreservedOverlays,
  type StyleOverlaySpec,
} from './style/preserve-custom-style-overlays';
import {
  injectHideAttributionStyles as injectHideAttributionStylesFn,
  injectAutoHideStyles as injectAutoHideStylesFn,
  isMaplibreLayoutCssLoaded,
} from './style/map-controls-styles';
import {
  parseUrlHashState as parseUrlHashStateFn,
  buildHashFromState,
  applyStateToMap,
} from './surface/map-url-sync';
import { bindWsMapSemanticEvents } from '../../../utils/map-semantic-events';
import {
  offWsMapEvent,
  onWsMapEvent,
  type WsMapEventHandler,
  type WsMapListenEvent,
} from '../../../utils/map-element-on';
import {
  createTerrainZoomHandler,
  cleanupTerrain as cleanupTerrainFn,
  createBuildingsZoomHandler,
  cleanup3DBuildings as cleanup3DBuildingsFn,
  setupHillshade as setupHillshadeFn,
  cleanupHillshade as cleanupHillshadeFn,
} from './surface/map-terrain-buildings';
import {
  checkAndUpdateStyle as checkAndUpdateStyleFn,
  ensureValidMapStyleAfterLoad as ensureValidMapStyleAfterLoadFn,
  createStyleImageMissingHandler,
} from './style/map-style';
import {
  whenStyleReady as whenStyleReadyFn,
  resizeAndRepaintMap as resizeAndRepaintMapFn,
  delayForWebGLRelease,
  registerLiveMap,
  unregisterLiveMap,
  waitUntilCanCreateMap,
} from './lifecycle/map-freeze';
import { safeResizeMap } from '../../../utils/map-utils';
import { resolveEmbedPointScale } from '../../../utils/embed-point-scale';
import {
  filterPoints as filterPointsFn,
  filterPolygons as filterPolygonsFn,
  filterIsochrones as filterIsochronesFn,
} from './surface/map-children';
import {
  setSharedPointSelection,
  getSharedPointSelection,
  clearSharedPointSelection,
  DEFAULT_SHARED_POINT_ID_PROPERTIES,
} from '../../../utils/layer-styles';

import { MapControlsState } from './map-controls-state';
import { mapEl } from './map-el';

export class MapPublicNav extends MapControlsState {
  public getMap(): MapInstance | null {
    return this.map;
  }

  /**
   * Embed scale for shared point layers (1 = full size).
   * Enabled with `compact-points` or explicit `point-scale="0.5"`.
   */
  public getEmbedPointScale(): number {
    const pointScaleAttr = this.getAttribute('point-scale');
    if (pointScaleAttr) {
      const explicit = parseFloat(pointScaleAttr);
      if (Number.isFinite(explicit) && explicit > 0) {
        return resolveEmbedPointScale({ embedPointScale: explicit });
      }
    }

    const compactAttr = this.getAttribute('compact-points');
    const compactPoints = compactAttr !== null && compactAttr !== 'false';
    if (!compactPoints) return 1;

    return resolveEmbedPointScale({
      map: this.map,
      container: this,
      compactPoints: true,
    });
  }

  public setCenter(lat: number, lng: number): void {
    this.setAttribute('lat', lat.toString());
    this.setAttribute('lng', lng.toString());
  }

  public setZoom(zoom: number): void {
    this.setAttribute('zoom', zoom.toString());
  }


  public on<E extends WsMapListenEvent>(
    event: E,
    handler: WsMapEventHandler<E>
  ): () => void {
    return onWsMapEvent(this, event, handler);
  }

  public off<E extends WsMapListenEvent>(
    event: E,
    handler: WsMapEventHandler<E>
  ): void {
    offWsMapEvent(this, event, handler);
  }

  public getBounds(): unknown {
    const map = this.map as { getBounds?: () => unknown } | null;
    return map?.getBounds?.();
  }

  public getZoom(): number | undefined {
    const map = this.map as { getZoom?: () => number } | null;
    return map?.getZoom?.();
  }

  public getCenter(): { lng: number; lat: number } | undefined {
    const map = this.map as { getCenter?: () => { lng: number; lat: number } } | null;
    return map?.getCenter?.();
  }

  public jumpTo(lat: number, lng: number, zoom?: number): void {
    this.moveCamera('jump', lat, lng, zoom);
  }

  public flyTo(lat: number, lng: number, zoom?: number): void {
    this.moveCamera('fly', lat, lng, zoom);
  }

  private moveCamera(motion: 'jump' | 'fly', lat: number, lng: number, zoom?: number): void {
    if (!this.map) return;

    const map = this.map as {
      flyTo?: (options: { center: [number, number]; zoom: number }) => void;
      jumpTo?: (options: { center: [number, number]; zoom: number }) => void;
      getZoom?: () => number;
    };

    const move = motion === 'jump' ? map.jumpTo : map.flyTo;
    if (!move) return;
    const targetZoom = zoom !== undefined ? zoom : (map.getZoom?.() ?? 10);
    move.call(map, {
      center: [lng, lat],
      zoom: targetZoom,
    });
  }

  // ============================================================================
  // Theme Management
  // ============================================================================

  /**
   * Get the current theme
   */
  public getTheme(): Theme {
    return this._currentTheme;
  }

  /**
   * Get the current theme name
   */
  public getThemeName(): ThemeName {
    return this._currentTheme.name;
  }

  /**
   * Set the theme by name
   * Updates both the map style and control styling
   */
  public setTheme(themeName: ThemeName): void {
    this.setAttribute('theme', themeName);
  }

  /**
   * Switch providers by recreating the map with the selected backend.
   */
  public async setProvider(providerName: string, styleUrl?: string): Promise<boolean> {
    const previousProviderName =
      this.getAttribute('provider') ?? 'protomaps';
    const previousStyleUrl = this.getAttribute('style-url');
    let previousCamera: {
      lat: number;
      lng: number;
      zoom: number;
      pitch: number;
      bearing: number;
    } | null = null;

    try {
      const camera = (() => {
        const map = this.map as {
          getCenter?: () => { lat: number; lng: number };
          getZoom?: () => number;
          getPitch?: () => number;
          getBearing?: () => number;
        } | null;
        if (!map?.getCenter) return null;
        const center = map.getCenter();
        const zoom = map.getZoom?.();
        if (!center || zoom === undefined) return null;
        return {
          lat: center.lat,
          lng: center.lng,
          zoom,
          pitch: map.getPitch?.() ?? 0,
          bearing: map.getBearing?.() ?? 0,
        };
      })();
      previousCamera = camera;

      await mapEl(this).teardownMapInstance({ markFrozen: false });
      this.setAttribute('provider', providerName);
      if (styleUrl) {
        this.setAttribute('style-url', styleUrl);
      } else {
        this.removeAttribute('style-url');
      }
      if (previousCamera) {
        this.setAttribute('lat', String(previousCamera.lat));
        this.setAttribute('lng', String(previousCamera.lng));
        this.setAttribute('zoom', String(previousCamera.zoom));
        this.setAttribute('pitch', String(previousCamera.pitch));
        this.setAttribute('bearing', String(previousCamera.bearing));
      }

      await mapEl(this).initializeMap();
      if (!this.map) {
        if (previousProviderName) {
          this.setAttribute('provider', previousProviderName);
        }
        if (previousStyleUrl) {
          this.setAttribute('style-url', previousStyleUrl);
        } else {
          this.removeAttribute('style-url');
        }
        await mapEl(this).initializeMap().catch(() => undefined);
        const error = new Error(`Could not initialize ${providerName} provider`);
        this.dispatchEvent(
          new CustomEvent('ws-map-provider-change', {
            detail: {
              success: false,
              provider: providerName,
              previousProvider: previousProviderName,
              error,
              map: this.map,
              element: this,
            },
            bubbles: true,
          }),
        );
        return false;
      }

      try {
        const map = this.map as {
          getStyle?: () => unknown;
          setStyle?: (style: unknown) => void;
          resize?: () => void;
          redraw?: () => void;
          once?: (event: string, handler: () => void) => void;
          off?: (event: string, handler: () => void) => void;
        };
        const hasStyle = (() => {
          try {
            const style = map.getStyle?.();
            return Boolean(style);
          } catch {
            return false;
          }
        })();

        if (!hasStyle) {
          const provider = getUIProviderByName(providerName);
          let replacementStyle: string | Record<string, unknown> | null = styleUrl ?? null;
          if (!replacementStyle) {
            if (typeof provider?.resolveStyleForTheme === 'function') {
              replacementStyle = await provider.resolveStyleForTheme(
                this.getAttribute('theme') ?? 'light'
              );
            } else if (typeof provider?.getStyleForTheme === 'function') {
              replacementStyle = provider.getStyleForTheme(
                this.getAttribute('theme') ?? 'light'
              );
            }
          }
          if (replacementStyle && typeof map.setStyle === 'function') {
            setMapStyleOnceReady(map as any, replacementStyle);
          }
        }
        map.resize?.();
        map.redraw?.();
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            map.off?.('idle', finish);
            resolve();
          };
          map.once?.('idle', finish);
          window.setTimeout(finish, 3000);
        });
      } catch (error) {
        debug.warn('Provider style guard failed', { providerName, error });
      }

      if (typeof (this as unknown as { whenStyleReady?: (timeout?: number) => Promise<void> }).whenStyleReady === 'function') {
        await (this as unknown as { whenStyleReady: (timeout?: number) => Promise<void> }).whenStyleReady(15000);
      }

      if (camera) {
        const map = this.map as {
          jumpTo?: (options: {
            center: [number, number];
            zoom: number;
            pitch?: number;
            bearing?: number;
          }) => void;
        };
        map.jumpTo?.({
          center: [camera.lng, camera.lat],
          zoom: camera.zoom,
          pitch: camera.pitch,
          bearing: camera.bearing,
        });
      }
      const repaintedMap = this.map as {
        resize?: () => void;
        redraw?: () => void;
        triggerRepaint?: () => void;
      };
      repaintedMap.resize?.();
      repaintedMap.redraw?.();
      repaintedMap.triggerRepaint?.();
      window.requestAnimationFrame(() => {
        repaintedMap.resize?.();
        repaintedMap.redraw?.();
        repaintedMap.triggerRepaint?.();
      });
      this.dispatchEvent(
        new CustomEvent('ws-map-provider-change', {
          detail: {
            success: true,
            provider: providerName,
            previousProvider: previousProviderName,
            styleUrl: styleUrl ?? null,
            map: this.map,
            element: this,
          },
          bubbles: true,
        }),
      );
      return true;
    } catch (error) {
      if (previousProviderName) {
        this.setAttribute('provider', previousProviderName);
      }
      if (previousStyleUrl) {
        this.setAttribute('style-url', previousStyleUrl);
      } else {
        this.removeAttribute('style-url');
      }
      await mapEl(this).initializeMap().catch(() => undefined);
      if (previousCamera && this.map) {
        const map = this.map as {
          jumpTo?: (options: {
            center: [number, number];
            zoom: number;
            pitch?: number;
            bearing?: number;
          }) => void;
        };
        map.jumpTo?.({
          center: [previousCamera.lng, previousCamera.lat],
          zoom: previousCamera.zoom,
          pitch: previousCamera.pitch,
          bearing: previousCamera.bearing,
        });
      }
      this.dispatchEvent(
        new CustomEvent('ws-map-provider-change', {
          detail: {
            success: false,
            provider: providerName,
            previousProvider: previousProviderName,
            error,
            element: this,
          },
          bubbles: true,
        }),
      );
      debug.log('setProvider failed', { providerName, error });
      return false;
    }
  }

  /**
   * Toggle between light and dark themes
   */
  public toggleTheme(): ThemeName {
    const newTheme = toggleThemeName(this._currentTheme.name);
    this.setTheme(newTheme);
    return newTheme;
  }

  /**
   * Apply a theme to the map (class-based; map style and event updated)
   */
  protected applyTheme(themeName: ThemeName): void {
    const theme = getTheme(themeName);
    this._currentTheme = theme;
    this.setAttribute('theme', themeName);
    this.syncThemeClass();
    debug.log('applyTheme', {
      themeName,
      mapStyle: theme.mapStyle,
      hasMap: !!this.map,
      isInitialized: this.isInitialized,
    });

    if (this.map && this.isInitialized) {
      this.updateMapStyle(theme.mapStyle);
    }

    this.dispatchEvent(
      new CustomEvent('ws-theme-change', {
        detail: { theme, themeName },
        bubbles: true,
      })
    );
  }

  /**
   * Temporarily filter the MapTiler SDK "distant style could not be loaded" message from console.
   * The SDK logs this in its own error handler when a style URL fails to load; we cannot prevent it.
   * Restore is scheduled after 1s and also runs on teardown (_freeze).
   */
  protected _installStyleLoadConsoleFilter(): void {
    if (this._styleLoadConsoleRestoreTimeout) {
      clearTimeout(this._styleLoadConsoleRestoreTimeout);
      this._styleLoadConsoleRestoreTimeout = null;
      if (this._styleLoadOriginalWarn) {
        console.warn = this._styleLoadOriginalWarn;
        this._styleLoadOriginalWarn = null;
      }
      if (this._styleLoadOriginalError) {
        console.error = this._styleLoadOriginalError;
        this._styleLoadOriginalError = null;
      }
    }
    const originalWarn = console.warn;
    const originalError = console.error;
    this._styleLoadOriginalWarn = originalWarn;
    this._styleLoadOriginalError = originalError;
    const filter = (msg: string): boolean =>
      /distant\s+style\s+could\s+not\s+be\s+loaded/i.test(msg);
    console.warn = (...args: unknown[]) => {
      const msg = consoleArgsMessage(args);
      if (filter(msg)) return;
      originalWarn.apply(console, args);
    };
    console.error = (...args: unknown[]) => {
      const msg = consoleArgsMessage(args);
      if (filter(msg)) return;
      originalError.apply(console, args);
    };
    this._styleLoadConsoleRestoreTimeout = setTimeout(() => {
      if (this._styleLoadOriginalWarn) {
        console.warn = this._styleLoadOriginalWarn;
        this._styleLoadOriginalWarn = null;
      }
      if (this._styleLoadOriginalError) {
        console.error = this._styleLoadOriginalError;
        this._styleLoadOriginalError = null;
      }
      this._styleLoadConsoleRestoreTimeout = null;
    }, 1000);
  }

  protected _restoreStyleLoadConsole(): void {
    if (this._styleLoadConsoleRestoreTimeout) {
      clearTimeout(this._styleLoadConsoleRestoreTimeout);
      this._styleLoadConsoleRestoreTimeout = null;
    }
    if (this._styleLoadOriginalWarn) {
      console.warn = this._styleLoadOriginalWarn;
      this._styleLoadOriginalWarn = null;
    }
    if (this._styleLoadOriginalError) {
      console.error = this._styleLoadOriginalError;
      this._styleLoadOriginalError = null;
    }
  }

  /**
   * Update the map's base style for theme switching.
   * Uses the current UI provider's getStyleForTheme so both MapTiler and Mapbox support light/dark.
   *
   * If the style URL fails to load (e.g. invalid/missing API key, network error), the SDK logs
   * "The distant style could not be loaded. Leaving the style as is." and the map keeps the
   * previous style. Ensure MapTiler API key is set (e.g. ws-map api-key or provider config).
   */
  protected updateMapStyle(styleName: string): void {
    void this._updateMapStyleAsync(styleName);
  }

  /** Theme/style swap — prefer async proxied StyleSpec when the provider can resolve one. */
  protected async _updateMapStyleAsync(styleName: string): Promise<void> {
    if (!this.map) return;

    const map = this.map as any;
    if (typeof map.setStyle !== 'function') return;
    const providerName = this.getAttribute('provider') || 'maptiler';
    const themeStyleName = resolveInitialMapStyle({
      provider: providerName,
      themeName: this._currentTheme.name,
      themeMapStyle: styleName,
      systemMapStyle: styleName,
    });
    debug.log('updateMapStyle', { styleName: themeStyleName, providerName });

    // MapTiler SDK logs "The distant style could not be loaded" in its own error handler; we cannot prevent it.
    // Temporarily filter that single message so the console stays clean when theme/style load fails.
    this._installStyleLoadConsoleFilter();

    // MapTiler often ignores transformStyle — pre-merge overlays into object styles before commit.
    const commitStyle = (next: string | StyleOverlaySpec | object): void => {
      let previous: StyleOverlaySpec | null = null;
      if (typeof map.getStyle === 'function') {
        try {
          previous = map.getStyle() as StyleOverlaySpec;
        } catch {
          previous = null;
        }
      }
      const merged = styleWithPreservedOverlays(
        previous,
        next as string | StyleOverlaySpec
      );
      setMapStyleOnceReady(
        map as any,
        merged,
        () => mapEl(this)._onStyleLoadReaddLayers(),
      );
    };

    const provider = getUIProviderByName(providerName);

    // Resolve style first. Prefer resolveStyleForTheme (MapTiler + proxy inlines TileJSON) so
    // workers do not fetch api.maptiler.com without Referer after a light/dark toggle.
    const resolveStyle =
      typeof provider?.resolveStyleForTheme === 'function'
        ? () => provider.resolveStyleForTheme!(themeStyleName)
        : typeof provider?.getStyleForTheme === 'function'
          ? async () => provider.getStyleForTheme!(themeStyleName)
          : null;

    if (resolveStyle) {
      const styleForTheme = await resolveStyle();
      if (styleForTheme == null) {
        if (providerName === 'maptiler' || providerName === 'protomaps') {
          debug.log('updateMapStyle skipped: no style for provider (set an API key, style URL, or PMTiles archive)'
          );
          return;
        }
        // Other providers: no style for this theme name, fall through to fallbacks
      } else {
        try {
          debug.log('setStyle via provider resolveStyleForTheme/getStyleForTheme', {
            provider: providerName,
            style: typeof styleForTheme === 'string' ? styleForTheme : '(object)',
          });
          commitStyle(styleForTheme);
          return;
        } catch (error) {
          console.warn('[ws-map] Failed to update map style:', error);
          return;
        }
      }
    }

    // Fallback: MapTiler-specific (e.g. when provider doesn't implement getStyleForTheme)
    const sdk = (window as any).maptilersdk;
    const apiKey = sdk?.config?.apiKey || this.getAttribute('api-key') || '';
    const normalized = themeStyleName.toLowerCase();
    const themeStyleNames = ['dataviz', 'dataviz-dark', 'light', 'dark'];
    if (themeStyleNames.includes(normalized) && apiKey) {
      const mapName =
        normalized === 'light' ? 'dataviz' : normalized === 'dark' ? 'dataviz-dark' : normalized;
      const styleUrl = `https://api.maptiler.com/maps/${mapName}/style.json?key=${apiKey}`;
      try {
        commitStyle(styleUrl);
        return;
      } catch (error) {
        console.warn('[ws-map] Failed to update map style:', error);
        return;
      }
    }

    if (sdk?.MapStyle) {
      const styleMap: Record<string, unknown> = {
        streets: sdk.MapStyle.STREETS?.DEFAULT,
        'streets-dark': sdk.MapStyle.STREETS?.DARK,
        satellite: sdk.MapStyle.SATELLITE?.DEFAULT,
        hybrid: sdk.MapStyle.HYBRID?.DEFAULT,
        outdoor: sdk.MapStyle.OUTDOOR?.DEFAULT,
        basic: sdk.MapStyle.BASIC?.DEFAULT,
      };
      const sdkStyle = styleMap[normalized];
      if (sdkStyle) {
        try {
          commitStyle(sdkStyle as StyleOverlaySpec | string);
          return;
        } catch (error) {
          console.warn('[ws-map] Failed to update map style via SDK:', error);
        }
      }
    }

    if (apiKey) {
      try {
        const styleUrl = `https://api.maptiler.com/maps/${normalized}/style.json?key=${apiKey}`;
        commitStyle(styleUrl);
      } catch (error) {
        console.warn('[ws-map] Failed to update map style:', error);
      }
    }
  }

  /**
   * Theme swaps use `mapStyleSwapOptions()` so app overlays survive `setStyle`.
   * `ws-map-style-load` remains a safety net when overlays cannot be preserved.
   */
}