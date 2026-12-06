/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapChildrenTrack } from './map-children-track';
export declare class MapFreezeRuntime extends MapChildrenTrack {
    unfreeze(poolIndex?: number): Promise<boolean>;
    /** Label for console logs (e.g. market slug from parent card or element id) */
    protected getMapLabel(): string;
    /**
     * Freeze the map - hide canvas and pause rendering
     * Destroys the WebGL context to free resources
     * Returns a Promise that resolves when the context is released
     */
    freeze(): Promise<void>;
    private runFreeze;
    /**
     * Remove map instance and release WebGL context.
     * Shared by freeze, re-init, and failed-load cleanup paths.
     */
    protected teardownMapInstance(options: {
        markFrozen: boolean;
    }): Promise<void>;
    /**
     * Internal freeze implementation - destroy map and free WebGL context
     * Browsers can only handle a few WebGL contexts, so we must destroy when frozen
     * Returns a Promise that resolves after the context is released
     */
    protected _freeze(): Promise<void>;
    /**
     * Internal unfreeze implementation - reinitialize the map
     * Since we destroy the map when frozen, we need to recreate it
     */
    protected _unfreeze(): Promise<void>;
    protected measureHostLayout(): {
        width: number;
        height: number;
    };
    protected applyHostLayoutFromAncestors(): void;
    /** Wait until the host has non-zero layout (pool cards can mount before flex sizing). */
    protected waitForHostDimensions(timeoutMs?: number): Promise<boolean>;
    /**
     * unfreeze finished with no map instance — avoid ws-map-failed for recoverable pool/layout cases.
     */
    protected failUnfreezeWithoutMap(cause: 'deferred-layout' | 'restore-without-map' | 'init-without-map'): boolean;
    whenStyleReady(timeout?: number): Promise<void>;
    protected resizeAndRepaintMap(): void;
}
