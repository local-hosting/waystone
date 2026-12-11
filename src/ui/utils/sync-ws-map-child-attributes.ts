/** Paint and geometry attrs for waystone map children (ws-h3, ws-isochrone, …). */
export type WsMapChildAttributeValue = string | number | boolean;

/**
 * Apply observed attributes on a map child CE.
 * Vue often binds paint keys as DOM properties — use this after `ref` mount.
 */
export function syncWsMapChildAttributes(
  element: Element | null | undefined,
  attrs: Record<string, WsMapChildAttributeValue | null | undefined>,
): void {
  if (!element) return;
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) {
      element.removeAttribute(key);
      continue;
    }
    element.setAttribute(key, String(value));
  }
}

/** Default non-interactive project-scope hex overlays (omit `interactive` attribute). */
export function clearWsMapChildInteractiveAttribute(element: Element | null | undefined): void {
  element?.removeAttribute('interactive');
}

export type WsH3PaintAttributes = {
  color: string;
  opacity: number;
  strokeColor: string;
  strokeWidth: number;
  /** When set with ring-k > 0, neighbor cells use this; center uses `opacity`. */
  ringOpacity?: number;
};

/** Vue does not reliably pass `color` / `opacity` to the `ws-h3` custom element. */
export function syncWsH3PaintAttributes(
  element: Element | null | undefined,
  paint: WsH3PaintAttributes,
): void {
  syncWsMapChildAttributes(element, {
    color: paint.color,
    opacity: paint.opacity,
    'stroke-color': paint.strokeColor,
    'stroke-width': paint.strokeWidth,
    'ring-opacity': paint.ringOpacity,
  });
}