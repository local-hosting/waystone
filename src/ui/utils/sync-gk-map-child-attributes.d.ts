/** Paint and geometry attrs for waystone map children (gk-h3, gk-isochrone, …). */
export type GkMapChildAttributeValue = string | number | boolean;
/**
 * Apply observed attributes on a map child CE.
 * Vue often binds paint keys as DOM properties — use this after `ref` mount.
 */
export declare function syncGkMapChildAttributes(element: Element | null | undefined, attrs: Record<string, GkMapChildAttributeValue | null | undefined>): void;
/** Default non-interactive project-scope hex overlays (omit `interactive` attribute). */
export declare function clearGkMapChildInteractiveAttribute(element: Element | null | undefined): void;
export type GkH3PaintAttributes = {
    color: string;
    opacity: number;
    strokeColor: string;
    strokeWidth: number;
};
/** Vue does not reliably pass `color` / `opacity` to the `gk-h3` custom element. */
export declare function syncGkH3PaintAttributes(element: Element | null | undefined, paint: GkH3PaintAttributes): void;
