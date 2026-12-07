/**
 * Map Collection Component
 *
 * Manages a pool of map instances. Only keeps poolSize maps active at a time.
 * LAZY freezing - only freezes maps when we need room for a new visible map.
 */
import { type MapElement } from '../map/map';
interface SlotInfo {
    slotElement: HTMLElement;
    mapElement: MapElement;
    isActive: boolean;
    isVisible: boolean;
    isActivating: boolean;
    failCount: number;
    lastFailTime: number;
    activationStartTime: number;
    lastHealthCheckAttempt: number;
    /** When we first saw placeholder with no map instance (avoid resetting during createMap()) */
    firstSeenNoMapInstanceAt: number;
    /** When we first saw "Restoring..." with map instance but !isInitialized (reset after 5s) */
    firstSeenRestoringAt: number;
}
import { MapCollectionPool } from './map-collection-pool';
export declare class MapCollectionObservers extends MapCollectionPool {
    protected handleNewMaps(): void;
    /**
     * Clean up slots for maps that have been removed from the DOM
     */
    protected handleRemovedMaps(): void;
    /**
     * Start periodic health check for stuck maps
     * Detects maps that have been loading for too long and resets them
     */
    protected startHealthCheck(): void;
    /**
     * Check for maps stuck in loading state and reset them.
     * Uses isCollectionHidden(). Stuck placeholder detection is handled by each map (ws-map-stuck / ws-map-failed).
     * Here we only handle "stuck activating" (collection started activation but map never responded).
     */
    protected checkStuckMaps(): void;
    /** Visible slots frozen mid-restore (e.g. HMR) can miss ws-map-stuck — nudge activation. */
    protected checkStuckRestoringPlaceholder(slot: SlotInfo, now: number): void;
    /** If slot has been activating longer than STUCK_ACTIVATING_MS, reset and schedule retry with backoff. */
    protected checkStuckActivating(slot: SlotInfo, now: number): void;
    protected cleanupAsync(): Promise<void>;
    protected cleanupState(): void;
    getStats(): {
        totalMaps: number;
        inUse: number;
        available: number;
    };
    getActiveMapNames(): string[];
    /** Active slots with status for UI (e.g. demo list). Status: ready = tiles painted (idle), loading = init or waiting for paint, error = failed. */
    getActiveMapEntries(): {
        id: string;
        status: 'ready' | 'loading' | 'error';
    }[];
}
export {};
