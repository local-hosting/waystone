/** Paint and geometry attrs for waystone map children (ws-h3, ws-isochrone, …). */
export type WsMapChildAttributeValue = string | number | boolean;
/**
 * Apply observed attributes on a map child CE.
 * Vue often binds paint keys as DOM properties — use this after `ref` mount.
 */
export declare function syncWsMapChildAttributes(element: Element | null | undefined, attrs: Record<string, WsMapChildAttributeValue | null | undefined>): void;
/** Default non-interactive project-scope hex overlays (omit `interactive` attribute). */
export declare function clearWsMapChildInteractiveAttribute(element: Element | null | undefined): void;
export type WsH3PaintAttributes = {
    color: string;
    opacity: number;
    strokeColor: string;
    strokeWidth: number;
    /** When set with ring-k > 0, neighbor cells use this; center uses `opacity`. */
    ringOpacity?: number;
};
/** Vue does not reliably pass `color` / `opacity` to the `ws-h3` custom element. */
export declare function syncWsH3PaintAttributes(element: Element | null | undefined, paint: WsH3PaintAttributes): void;
