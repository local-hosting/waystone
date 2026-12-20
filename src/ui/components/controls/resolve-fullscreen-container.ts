/**
 * Resolve the DOM node MapLibre/Mapbox FullscreenControl should make fullscreen.
 *
 * Prefer `closest` from the control host so multi-map pages fullscreen the right shell.
 */

export function resolveFullscreenContainer(
  container: string | HTMLElement | null | undefined,
  from?: Element | null
): HTMLElement | undefined {
  if (container instanceof HTMLElement) {
    return container;
  }

  if (typeof container !== 'string') {
    return undefined;
  }

  const selector = container.trim();
  if (!selector) {
    return undefined;
  }

  if (from) {
    const closest = from.closest(selector);
    if (closest instanceof HTMLElement) {
      return closest;
    }
  }

  if (typeof document === 'undefined') {
    return undefined;
  }

  const found = document.querySelector(selector);
  return found instanceof HTMLElement ? found : undefined;
}
