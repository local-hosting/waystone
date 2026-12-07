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
import { MapCollectionBase } from './map-collection-base';
export declare class MapCollectionPool extends MapCollectionBase {
    protected processVisibilityChanges(): Promise<void>;
    /** Fill missing provider/credentials on pool-managed ws-map before unfreeze. */
    protected ensureSlotAttributes(slotInfo: SlotInfo): void;
    protected slotReadyForActivation(slotInfo: SlotInfo): boolean;
    /** Unfreeze the slot's map; returns true on success. Logs and handles missing unfreeze. */
    protected unfreezeSlot(slotInfo: SlotInfo): Promise<boolean>;
    /**
     * Unfreeze a slot - will make room if needed.
     * Protected against concurrent activation and fast scrolling.
     */
    protected activateSlot(slotInfo: SlotInfo): Promise<void>;
    /**
     * Freeze one active slot to free a WebGL context.
     * Prefers maps outside the strict activation viewport, then furthest from center.
     */
    protected deactivateOneForPool(): Promise<boolean>;
    protected getSlotId(element: HTMLElement): string;
    protected setupMutationObserver(): void;
}
export {};
