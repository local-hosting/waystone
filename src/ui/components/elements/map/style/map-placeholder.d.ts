/**
 * Map placeholder content (Single Responsibility: loading/restoring message DOM)
 */
/** One-shot timeout ms: fire ws-map-stuck if placeholder still visible after this. */
export declare const STUCK_PLACEHOLDER_MS = 10000;
/**
 * Create placeholder HTML with optional spinner (spinner left, text right).
 * Pure function; injects keyframes style once per document.
 */
export declare function createPlaceholderContent(text: string, showSpinner: boolean): string;
/** Inline style for the loading placeholder. Fallbacks are light (theme.css :root defaults). */
export declare const MAP_PLACEHOLDER_STYLE = "position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--ws-placeholder-background, #f5f5f5); color: var(--ws-placeholder-text, #6b7280); display: flex; flex-direction: row; align-items: center; justify-content: center; gap: 0.75rem; font-size: 0.9rem; z-index: 1;";
export declare function getPlaceholderSelector(): string;
