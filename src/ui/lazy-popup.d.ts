/**
 * Lazy Popup Utilities
 *
 * Defers loading of waystone's popup module (246 KB) from the critical path.
 * PopupElement is only needed for user interactions (click, close, hover),
 * never during initial page render.
 *
 * The module loads on first use (hover or click that opens a popup).
 * Sync wrappers fall back gracefully if the module hasn't loaded yet
 * (e.g. remove popup without fade).
 */
import type * as PopupModuleTypes from './components/elements/popup/popup';
type PopupModule = typeof PopupModuleTypes;
/** Trigger background fetch of the popup module. */
export declare function preloadPopupModule(): void;
/** Async access — resolves immediately if already cached. */
export declare function getPopupModule(): Promise<PopupModule>;
/** Sync access — returns null if not yet loaded. */
export declare function getPopupModuleSync(): PopupModule | null;
/**
 * Fade out a popup with animation.
 * Falls back to instant remove() if the popup module isn't loaded yet.
 */
export declare function fadeOutPopup(popup: any, callback: () => void): void;
/**
 * Close all popups on a map instance.
 * No-ops if the popup module isn't loaded yet (no popups exist anyway).
 */
export declare function closeAllPopups(map: any): void;
/**
 * Dispatch event to close popups in other map instances.
 * @param sourceId — identifier for the source map (e.g. market slug)
 */
export declare function dispatchClearPopupsEvent(sourceId?: string): void;
/**
 * Listen for clear-popup events from other maps.
 * @param sourceId — this map's identifier (won't trigger for own events)
 * @param onClear — callback when another map requests popup clearing
 * @returns unsubscribe function
 */
export declare function onClearPopupsEvent(sourceId: string, onClear: () => void): () => void;
import type { PopupCloseReason } from './utils/popup-close-reason';
export type { PopupCloseReason } from './utils/popup-close-reason';
export { setPopupCloseReason, takePopupCloseReason, peekPopupCloseReason } from './utils/popup-close-reason';
export type PopupClosedDetail = {
    popup?: unknown;
    map?: unknown;
    reason?: PopupCloseReason;
};
/**
 * Listen for ws-popup-closed (dispatched by waystone popup-api on close).
 */
export declare function onPopupClosedEvent(handler: (detail: PopupClosedDetail) => void, target?: EventTarget): () => void;
