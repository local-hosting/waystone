/**
 * Resolve the DOM node MapLibre/Mapbox FullscreenControl should make fullscreen.
 *
 * Prefer `closest` from the control host so multi-map pages fullscreen the right shell.
 */
export declare function resolveFullscreenContainer(
  container: string | HTMLElement | null | undefined,
  from?: Element | null
): HTMLElement | undefined;
