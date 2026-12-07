/**
 * Map Component
 *
 * Main map container component
 *
 * Usage:
 * <ws-map lat="40.7128" lng="-74.006" zoom="10" style="streets"></ws-map>
 */
import { MapBase } from './map-base';
export declare class MapConnectedInit extends MapBase {
    connectedCallback(): Promise<void>;
    /**
     * Override disconnectedCallback to preserve map instance when element is moved
     * This is critical for map pool reuse - we don't want to destroy the map instance
     * when the element is moved between cards, only when it's permanently removed
     *
     * For map pool reuse, we preserve the map instance so it can be reused.
     * The map will only be cleaned up if explicitly removed via remove() or similar.
     */
    disconnectedCallback(): void;
    /**
     * Release listeners and WebGL only if the element stays detached past the grace window.
     * Framework re-renders and Vite HMR re-attach the same element well within it, keeping the map.
     */
    protected scheduleDetachedFreeze(): void;
    protected cancelDetachedFreeze(): void;
    /** Free WebGL from a detached map this element replaces (framework remount with the same id). */
    protected releaseReplacedMaps(): void;
    private releaseDetached;
    protected protomapsConfigFromAttributes(): {
        apiKey?: string;
        styleUrl?: string;
        pmtilesUrl?: string;
        labelLanguage?: string;
    };
    initializeMap(): Promise<void>;
    /** Retry init when WebGL budget or transient createMap failure left the placeholder visible. */
    protected scheduleStandaloneInitRetry(delayMs?: number): void;
    protected noteMapInitSkip(reason: string, extra?: Record<string, unknown>): void;
    private runInitializeMap;
}
