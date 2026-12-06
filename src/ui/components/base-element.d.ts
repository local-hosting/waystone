/**
 * Base Element Component
 *
 * Shared base class for all UI components
 * Handles provider integration, lifecycle management, and common utilities
 */
import type { BaseUIProvider, MapInstance } from '../providers/types';
import type { ServiceCapability } from '@local-hosting/waystone/service/types';
/**
 * Base class for all map UI components
 * Provides common functionality and lifecycle management
 */
export declare class BaseElement extends HTMLElement {
    protected control: any;
    protected map: MapInstance | null;
    protected mapElement: HTMLElement | null;
    protected isInitialized: boolean;
    private _controlAddedToMap;
    private _waitingForTransform;
    /** Bumps on each recreate so superseded async recreates do not re-add stale controls. */
    private _recreateGeneration;
    private static _styleReadyCache;
    /**
     * Override this method in subclasses to create the specific control
     * Should return the SDK control instance
     */
    protected createControl(): Promise<any>;
    /**
     * Override this method to get default position for the control
     */
    protected getDefaultPosition(): string;
    /**
     * Override this method to handle control-specific attribute changes
     */
    protected handleAttributeChange(name: string, oldValue: string | null, newValue: string | null): void;
    /**
     * Override this method to set up control-specific event forwarding
     */
    protected setupEventForwarding(): void;
    /**
     * Get the current UI provider
     * First checks parent map element's provider attribute, then falls back to global default
     */
    protected getUIProvider(): BaseUIProvider;
    /**
     * Get a provider that supports a specific API capability
     */
    protected getService(capability: ServiceCapability): any;
    /**
     * Wait for map style to be loaded before executing callback
     * Prevents "Style is not done loading" errors
     * Optimized: Uses shared cache per map instance so multiple elements share the same promise
     */
    protected waitForStyleLoaded(callback: () => void): void;
    connectedCallback(): Promise<void>;
    /**
     * Override in subclasses to indicate if component should wait for map
     * Controls should wait, geometry elements might not need to
     */
    protected shouldWaitForMap(): boolean;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, _oldValue: string | null, _newValue: string | null): void;
    /**
     * Called when parent map is unloading
     * Override in subclasses to clean up
     */
    protected onMapUnload(): void;
    /**
     * Called when WebGL context is lost
     * Override in subclasses to clean up
     */
    protected onContextLost(): void;
    /**
     * Called when map is ready
     * Controls call addControlToMap(), other components can override
     */
    protected onMapReady(): Promise<void>;
    /**
     * Wait for map load event to ensure all internal APIs are ready
     * This is especially important for MapTiler SDK controls which need
     * the map to be fully initialized with all internal properties including transform/projection
     */
    private waitForMapLoad;
    /**
     * Add control to map with position
     * Ensures map is loaded before adding controls to prevent initialization errors
     * Prevents duplicate additions by checking if control is already on the map
     */
    protected addControlToMap(): void;
    /**
     * Update control position on the map
     */
    protected updateControlPosition(newPosition: string): void;
    /**
     * Public API: Get the underlying control instance
     */
    getControl(): any;
    /**
     * Public API: Get the map instance
     */
    getMap(): any;
    /**
     * Utility: Recreate control when attributes change
     */
    protected recreateControl(): Promise<void>;
    /**
     * Utility: Clean up map layers and sources
     */
    protected cleanupMapLayers(layerIds?: string[], sourceIds?: string[]): void;
    /**
     * Utility: Set up standard layer interactivity
     *
     * Dispatches three raw events (`${prefix}-click`, `${prefix}-mouseenter`,
     * `${prefix}-mouseleave`) and two semantic hover events
     * (`gk-${prefix}-hover`, `gk-${prefix}-hover-end`) that bubble up the DOM.
     */
    protected setupLayerInteractivity(layerId: string, eventPrefix: string): void;
    /**
     * Utility: Set up cursor pointer handling for a layer
     * This can be used independently of setupLayerInteractivity
     * @param layerId - Layer ID to attach cursor handlers to
     * @param cursor - Cursor style (default: 'pointer')
     * @returns Cleanup function to remove event listeners
     */
    protected setupLayerCursor(layerId: string, cursor?: string): (() => void) | null;
    /**
     * Utility: Remove layer interactivity listeners
     */
    protected removeLayerInteractivity(layerId: string): void;
    /**
     * Utility: Toggle layer visibility
     */
    protected toggleLayerVisibility(layerIds: string | string[], createMethod?: (() => void) | null): void;
    /**
     * Utility: Update paint properties
     */
    protected updatePaintProperties(layerId: string, properties: Record<string, any>): void;
    /**
     * Utility: Calculate bounds from coordinates using waystone
     */
    protected calculateBounds(coordinates: number[][]): any;
    /**
     * Safely set an attribute, handling JSDOM/Happy-DOM limitations
     * In test environments, setting attributes can throw NotSupportedError
     * Falls back to storing as a property if attribute setting fails
     * @param name - Attribute name
     * @param value - Attribute value
     */
    protected safeSetAttribute(name: string, value: string): void;
    /**
     * Safely get an attribute, checking both the attribute and fallback properties
     * (for JSDOM/Happy-DOM compatibility when setAttribute fails)
     * @param name - Attribute name
     * @returns Attribute value or null
     */
    protected safeGetAttribute(name: string): string | null;
    /**
     * Apply stored create options as attributes
     * Called from connectedCallback to set attributes from factory methods
     * Subclasses should override to apply their specific options
     * @param options - Options object from factory method
     */
    protected applyCreateOptions(_options: Record<string, any>): void;
}
