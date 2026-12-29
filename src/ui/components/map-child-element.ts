/**
 * Map Child Element
 *
 * Base class for elements that are children of a ws-map element
 * (points, polygons, markers, polylines, popups, isochrones, h3)
 *
 * Handles finding parent map and listening for map ready events
 */

import { BaseElement } from './base-element';
import { getUIProvider as getGlobalUIProvider, getUIProviderByName } from '../providers/registry';
import { createWaystoneLogger } from '../utils/logger';
import type { MapInstance } from '../providers/types';

const { debug } = createWaystoneLogger('map-child');

/**
 * Base class for elements that need a parent ws-map
 */
export class MapChildElement extends BaseElement {
  /**
   * Find the ws-map element from a map instance (static utility)
   * Traverses up from the map's container to find the parent ws-map element
   * Useful for static methods that need to find the map element from a map instance
   */
  public static findMapElementFromInstance(map: any): HTMLElement | null {
    if (!map) return null;

    // Try to get container from map instance
    const container = map.getContainer?.();
    if (!container) return null;

    // Traverse up the DOM tree to find ws-map element
    let element: HTMLElement | null = container as HTMLElement;
    while (element) {
      if (element.tagName?.toLowerCase() === 'ws-map') {
        return element;
      }
      element = element.parentElement;
    }

    return null;
  }

  /**
   * Get UI provider from map element or fall back to global (static utility)
   * Useful for static methods that need to get the provider from a map instance
   */
  public static getProviderFromMapInstance(map: any): any {
    // Find the ws-map element from the map instance
    const mapElement = MapChildElement.findMapElementFromInstance(map);

    if (mapElement) {
      // Get provider name from map element attribute
      const providerName = mapElement.getAttribute('provider');
      if (providerName) {
        const provider = getUIProviderByName(providerName);
        if (provider) {
          return provider;
        }
      }

      // Try to get provider from the map element itself (if it's a MapElement instance)
      const mapElementInstance = mapElement as any;
      if (mapElementInstance.getUIProvider) {
        try {
          return mapElementInstance.getUIProvider();
        } catch {
          // Silently fall through to global provider
        }
      }
    }

    // Fall back to global provider
    try {
      return getGlobalUIProvider();
    } catch (error) {
      console.error('[ws-map-child] Failed to get global provider:', error);
      return null;
    }
  }
  // Event handler references for cleanup
  private _mapReadyHandler: (() => void | Promise<void>) | null = null;
  protected _mapUnloadHandler: (() => void) | null = null;
  private _styleLoadHandler: (() => void) | null = null;
  private _styleLoadFrame: number | null = null;
  private _contextLostHandler: (() => void) | null = null;
  private _mapReadyParent: HTMLElement | null = null;
  private _processedMapInstances: WeakSet<MapInstance> = new WeakSet();

  async connectedCallback(): Promise<void> {
    // Find parent map first
    this.addToParentMap();
    // Then call base class
    await super.connectedCallback();
  }

  /**
   * Check if map style is ready (synchronous check)
   * Returns true if style is ready, false otherwise
   */
  protected isMapStyleReady(): boolean {
    if (!this.map) return false;

    const getStyle = (this.map as { getStyle?: () => unknown }).getStyle;
    if (typeof getStyle === 'function') {
      try {
        if (getStyle.call(this.map) == null) return false;
      } catch {
        return false;
      }
    }
    const isStyleLoaded = (this.map as { isStyleLoaded?: () => boolean }).isStyleLoaded;
    if (isStyleLoaded) {
      try {
        return isStyleLoaded.call(this.map);
      } catch {
        return false;
      }
    }

    const loaded = (this.map as { loaded?: () => boolean }).loaded;
    if (loaded) {
      try {
        return loaded.call(this.map);
      } catch {
        return false;
      }
    }

    return false;
  }

  /**
   * Wait for map style to be ready before proceeding
   * Uses the map element's whenStyleReady method if available
   * Optimized to check if style is already loaded before waiting
   */
  protected async waitForMapStyleReady(): Promise<void> {
    if (!this.map || !this.mapElement) return;

    // Use synchronous check first to avoid Promise microtask
    if (this.isMapStyleReady()) {
      return; // Style already loaded, no need to wait
    }

    const mapElement = this.mapElement as HTMLElement & {
      whenStyleReady?: (timeout?: number) => Promise<void>;
    };

    // Use map element's whenStyleReady if available (with shorter timeout)
    if (mapElement.whenStyleReady) {
      try {
        await mapElement.whenStyleReady(2000); // Reduced timeout - style should be ready by now
      } catch {
        // Timeout or error - continue anyway (style might still be usable)
      }
      return;
    }

    // Fallback: wait for style load event with short timeout
    return new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        if (this.map && this.map.off) {
          this.map.off('load', loadHandler);
          this.map.off('style.load', styleLoadHandler);
          this.map.off('idle', loadHandler);
        }
        resolve(); // Resolve anyway after timeout - style might still work
      }, 2000); // Reduced timeout

      const loadHandler = () => {
        clearTimeout(timeout);
        if (this.map && this.map.off) {
          this.map.off('load', loadHandler);
          this.map.off('style.load', styleLoadHandler);
          this.map.off('idle', loadHandler);
        }
        resolve();
      };

      const styleLoadHandler = () => {
        clearTimeout(timeout);
        if (this.map && this.map.off) {
          this.map.off('load', loadHandler);
          this.map.off('style.load', styleLoadHandler);
          this.map.off('idle', loadHandler);
        }
        resolve();
      };

      if (this.map && this.map.on) {
        this.map.on('load', loadHandler);
        this.map.on('style.load', styleLoadHandler);
        this.map.on('idle', loadHandler);
      } else {
        clearTimeout(timeout);
        resolve(); // No event system, resolve immediately
      }
    });
  }

  /**
   * Override onMapReady to add guard against duplicate calls
   */
  protected async onMapReady(): Promise<void> {
    // Prevent duplicate calls for the same map instance
    if (this.map && this._processedMapInstances.has(this.map)) {
      return;
    }

    if (this.map) {
      this._processedMapInstances.add(this.map);
    }

    await super.onMapReady();
  }

  /**
   * Find parent ws-map element and initialize component
   * Handles map reinitialization by re-listening for ws-map-ready events
   */
  protected addToParentMap(): void {
    // Clean up any existing event listeners
    this._cleanupMapListeners();

    let parent = this.parentElement;

    while (parent) {
      if (parent.tagName.toLowerCase() === 'ws-map') {
        this.mapElement = parent;
        // Type guard: check if parent has getMap method
        const mapElement = parent as HTMLElement & { getMap?: () => MapInstance | null };
        const map = mapElement.getMap?.();

        // Always set up event listener for ws-map-ready to handle freeze/unfreeze
        // This ensures child elements re-initialize when map unfreezes
        const handleMapReady = async () => {
          const currentMap = mapElement.getMap?.();
          if (currentMap) {
            this.map = currentMap;
            // Check if style is ready synchronously first to avoid microtask
            if (this.isMapStyleReady()) {
              // Style ready - initialize immediately (synchronous, no microtasks)
              this.onMapReady();
            } else {
              // Style not ready - wait for it (async, but only when necessary)
              await this.waitForMapStyleReady();
              this.onMapReady();
            }
          }
        };

        this._mapReadyHandler = handleMapReady;
        this._mapReadyParent = parent;
        parent.addEventListener('ws-map-ready', handleMapReady);

        // If map already exists, check if style is ready and initialize immediately
        // The event listener above will handle re-initialization on unfreeze
        // Note: onMapReady() will guard against duplicates, so it's safe to call both here and in the event handler
        if (map) {
          this.map = map;
          // Use synchronous check to avoid Promise microtask
          if (this.isMapStyleReady()) {
            // Style is ready - initialize immediately (synchronous, no microtasks)
            this.onMapReady();
          } else {
            // Style not ready - wait for it (async, but only when necessary)
            this.waitForMapStyleReady().then(() => {
              this.onMapReady();
            });
          }
        }

        // Listen for map unload to clean up resources
        const handleMapUnload = () => {
          this.onMapUnload();
        };

        this._mapUnloadHandler = handleMapUnload;
        parent.addEventListener('ws-map-unload', handleMapUnload);

        // Safety net: theme swaps usually preserve overlays via transformStyle; children
        // no-op onStyleLoad when their source/layer still exist. Defer one frame to avoid
        // MapTiler coalesceChanges during the same render as the event.
        const handleStyleLoad = () => {
          debug.log('ws-map-style-load received', { tagName: this.tagName });
          if (this._styleLoadFrame != null) cancelAnimationFrame(this._styleLoadFrame);
          this._styleLoadFrame = requestAnimationFrame(() => {
            this._styleLoadFrame = null;
            if (!this.isConnected) return;
            debug.log('onStyleLoad running', { tagName: this.tagName });
            this.onStyleLoad();
          });
        };

        this._styleLoadHandler = handleStyleLoad;
        parent.addEventListener('ws-map-style-load', handleStyleLoad);

        // Listen for WebGL context loss
        const handleContextLost = () => {
          this.onContextLost();
        };

        this._contextLostHandler = handleContextLost;
        parent.addEventListener('ws-map-context-lost', handleContextLost);

        return;
      }

      parent = parent.parentElement;
    }

    debug.warn(`No parent ws-map element found for ${this.constructor.name}`);
  }

  /**
   * Clean up map event listeners
   */
  private _cleanupMapListeners(): void {
    if (this._mapReadyHandler && this._mapReadyParent) {
      this._mapReadyParent.removeEventListener('ws-map-ready', this._mapReadyHandler);
      this._mapReadyHandler = null;
    }

    if (this._mapUnloadHandler && this._mapReadyParent) {
      this._mapReadyParent.removeEventListener('ws-map-unload', this._mapUnloadHandler);
      this._mapUnloadHandler = null;
    }

    if (this._styleLoadHandler && this._mapReadyParent) {
      this._mapReadyParent.removeEventListener('ws-map-style-load', this._styleLoadHandler);
      this._styleLoadHandler = null;
    }
    if (this._styleLoadFrame != null) {
      cancelAnimationFrame(this._styleLoadFrame);
      this._styleLoadFrame = null;
    }

    if (this._contextLostHandler && this._mapReadyParent) {
      this._mapReadyParent.removeEventListener('ws-map-context-lost', this._contextLostHandler);
      this._contextLostHandler = null;
    }

    this._mapReadyParent = null;
    // Disconnect removes child layers while map-pool reuse keeps `this.map`.
    // Allow onMapReady to run again when the element reconnects.
    if (this.map) {
      this._processedMapInstances.delete(this.map);
    }
  }

  disconnectedCallback(): void {
    // Clean up stored event listeners to prevent memory leaks
    this._cleanupMapListeners();
    super.disconnectedCallback();
  }

  /**
   * Called after `ws-map-style-load` (fallback when overlays were not preserved).
   * Override in subclasses; prefer no-op when source/layer still exist.
   */
  protected onStyleLoad(): void {
    // Default: no-op; PointElement, IsochroneElement, PopupElement override when needed
  }

  /**
   * Override onMapUnload to clear processed map instances
   * This allows the element to be re-initialized if the map is recreated
   */
  protected onMapUnload(): void {
    // Clear processed instances so we can process the map again if it's recreated
    if (this.map) {
      this._processedMapInstances.delete(this.map);
    }
    super.onMapUnload();
  }
}
