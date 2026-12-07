/**
 * Map control CSS injection (Single Responsibility: hide attribution, auto-hide controls)
 */

const HIDE_ATTRIBUTION_STYLE_ID = 'ws-hide-attribution-style';
const AUTO_HIDE_STYLE_ID = 'ws-auto-hide-controls-style';

/** True when MapLibre corner control layout rules are present (Vite-injected CSS has no href). */
export function isMaplibreLayoutCssLoaded(): boolean {
  if (typeof document === 'undefined') return false;
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        const selector = (rule as CSSStyleRule).selectorText;
        if (selector?.includes('.maplibregl-ctrl-top-right')) return true;
      }
    } catch {
      // Cross-origin stylesheets
    }
  }
  return false;
}

export function injectHideAttributionStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(HIDE_ATTRIBUTION_STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = HIDE_ATTRIBUTION_STYLE_ID;
  style.textContent = `
    .ws-hide-attribution .maplibregl-ctrl-attrib,
    .ws-hide-attribution .mapboxgl-ctrl-attrib,
    .ws-hide-attribution .maplibregl-ctrl-attrib-button,
    .ws-hide-attribution .mapboxgl-ctrl-attrib-button,
    .ws-hide-attribution .maplibregl-ctrl-attrib-inner,
    .ws-hide-attribution .mapboxgl-ctrl-attrib-inner,
    .ws-hide-attribution .maplibregl-ctrl-logo,
    .ws-hide-attribution .mapboxgl-ctrl-logo,
    .ws-hide-attribution .maptiler-ctrl-logo,
    .ws-hide-attribution .maplibregl-compact,
    .ws-hide-attribution .mapboxgl-compact,
    .ws-hide-attribution .maplibregl-compact-show,
    .ws-hide-attribution .mapboxgl-compact-show,
    .ws-hide-attribution a[href*="maptiler"],
    .ws-hide-attribution a[href*="mapbox"],
    .ws-hide-attribution a[href*="protomaps"],
    .ws-hide-attribution a[href*="maplibre"],
    .ws-hide-attribution a[href*="openstreetmap"] {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
  `;
  document.head.appendChild(style);
}

export function injectAutoHideStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(AUTO_HIDE_STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = AUTO_HIDE_STYLE_ID;
  style.textContent = `
    ws-map.ws-controls-hidden .maplibregl-ctrl-group,
    ws-map.ws-controls-hidden .mapboxgl-ctrl-group,
    ws-map.ws-controls-hidden .maplibregl-ctrl,
    ws-map.ws-controls-hidden .mapboxgl-ctrl,
    ws-map.ws-controls-hidden [class*="maplibregl-ctrl"],
    ws-map.ws-controls-hidden [class*="mapboxgl-ctrl"],
    .ws-controls-hidden .maplibregl-ctrl-group,
    .ws-controls-hidden .mapboxgl-ctrl-group,
    .ws-controls-hidden .maplibregl-ctrl,
    .ws-controls-hidden .mapboxgl-ctrl {
      opacity: 0 !important;
      pointer-events: none !important;
      transition: opacity 0.2s ease-in-out !important;
    }
    ws-map:not(.ws-controls-hidden) .maplibregl-ctrl-group,
    ws-map:not(.ws-controls-hidden) .mapboxgl-ctrl-group,
    ws-map:not(.ws-controls-hidden) .maplibregl-ctrl,
    ws-map:not(.ws-controls-hidden) .mapboxgl-ctrl,
    ws-map:not(.ws-controls-hidden) [class*="maplibregl-ctrl"],
    ws-map:not(.ws-controls-hidden) [class*="mapboxgl-ctrl"] {
      opacity: 1 !important;
      pointer-events: auto !important;
      transition: opacity 0.2s ease-in-out;
    }
  `;
  document.head.appendChild(style);
}
