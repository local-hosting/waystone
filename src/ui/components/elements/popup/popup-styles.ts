/**
 * Popup CSS styles (Single Responsibility: inject and provide popup styles)
 */

const STYLE_ID = 'waystone-popup-styles';

export function getPopupStylesCss(): string {
  return `
  /* Waystone Popup Styles - Theme-aware via CSS variables */
  /* Variables are set by ws-map theme system, with dark theme defaults */
  
  /* CRITICAL: Fix canvas container position (MapLibre sometimes offsets it) */
  .maplibregl-canvas-container {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
  }
  
  /* Ensure popup is above canvas */
  .maplibregl-popup {
    z-index: 10;
  }
  
  /* Fade-out animation */
  .maplibregl-popup {
    transition: opacity 0.3s ease-out;
  }
  
  .maplibregl-popup.waystone-popup-fading {
    opacity: 0;
  }

  /* Popup background and text - uses CSS variables with dark theme defaults */
  .maplibregl-popup-content,
  .mapboxgl-popup-content {
    background: var(--ws-popup-background, rgb(22, 27, 34)) !important;
    color: var(--ws-popup-text, #c9d1d9) !important;
    border: var(--ws-popup-border, none);
    box-shadow: var(--ws-popup-shadow, none);
    position: relative;
    padding: 12px 14px;
    border-radius: var(--ws-popup-border-radius, 6px);
    min-width: 280px;
    max-width: 400px;
    overflow-wrap: break-word;
    word-wrap: break-word;
  }

  /* Popup tip color - match background for all anchor positions */
  .maplibregl-popup-anchor-bottom .maplibregl-popup-tip,
  .mapboxgl-popup-anchor-bottom .mapboxgl-popup-tip {
    border-top-color: var(--ws-popup-background, rgb(22, 27, 34)) !important;
  }

  .maplibregl-popup-anchor-top .maplibregl-popup-tip,
  .mapboxgl-popup-anchor-top .mapboxgl-popup-tip {
    border-bottom-color: var(--ws-popup-background, rgb(22, 27, 34)) !important;
  }

  .maplibregl-popup-anchor-left .maplibregl-popup-tip,
  .mapboxgl-popup-anchor-left .mapboxgl-popup-tip {
    border-right-color: var(--ws-popup-background, rgb(22, 27, 34)) !important;
  }

  .maplibregl-popup-anchor-right .maplibregl-popup-tip,
  .mapboxgl-popup-anchor-right .mapboxgl-popup-tip {
    border-left-color: var(--ws-popup-background, rgb(22, 27, 34)) !important;
  }

  .maplibregl-popup-anchor-bottom-left .maplibregl-popup-tip,
  .maplibregl-popup-anchor-bottom-right .maplibregl-popup-tip,
  .mapboxgl-popup-anchor-bottom-left .mapboxgl-popup-tip,
  .mapboxgl-popup-anchor-bottom-right .mapboxgl-popup-tip {
    border-top-color: var(--ws-popup-background, rgb(22, 27, 34)) !important;
  }

  .maplibregl-popup-anchor-top-left .maplibregl-popup-tip,
  .maplibregl-popup-anchor-top-right .maplibregl-popup-tip,
  .mapboxgl-popup-anchor-top-left .mapboxgl-popup-tip,
  .mapboxgl-popup-anchor-top-right .mapboxgl-popup-tip {
    border-bottom-color: var(--ws-popup-background, rgb(22, 27, 34)) !important;
  }

  /* Close button styling */
  .maplibregl-popup-close-button,
  .mapboxgl-popup-close-button {
    position: absolute;
    top: 4px;
    right: 4px;
    padding: 4px 8px;
    font-size: 18px;
    line-height: 1;
    color: var(--ws-popup-close-button, #8b949e);
    background: transparent;
    border: none;
    cursor: pointer;
    z-index: 1;
  }

  .maplibregl-popup-close-button:hover,
  .mapboxgl-popup-close-button:hover {
    color: var(--ws-popup-text, #c9d1d9);
    background: var(--ws-popup-tag-background, rgba(139, 148, 158, 0.15));
    border-radius: 4px;
  }

  /* Utility classes for structured content */
  .waystone-popup-content {
    display: block;
    min-width: 60px;
    max-width: 100%;
    width: 100%;
    box-sizing: border-box;
    overflow-wrap: break-word;
    word-wrap: break-word;
    overflow: hidden;
  }
  
  h4.waystone-popup-title {
    margin: 0 0 2px 0;
    padding-right: 24px;
    font-weight: 700;
    color: var(--ws-popup-text, #c9d1d9);
    font-size: 12px;
    line-height: 1.4;
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  a.waystone-popup-title-link {
    color: var(--ws-popup-link-color, #58a6ff);
    text-decoration: underline;
    font: inherit;
  }

  a.waystone-popup-title-link:hover {
    filter: brightness(1.15);
  }

  .waystone-popup-content--listing {
    overflow: visible;
  }

  .waystone-popup-title-text {
    min-width: 0;
    max-width: 280px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .waystone-popup-title-badges {
    flex-shrink: 0;
  }

  .waystone-popup-title-badges > .waystone-popup-badge:first-of-type {
    margin-left: 0;
  }

  .waystone-popup-badge {
    display: inline;
    margin-left: 6px;
    background: var(--ws-popup-link-color, #58a6ff);
    color: #fff;
    font-size: 10px;
    font-weight: 600;
    border-radius: 3px;
    padding: 1px 5px;
    vertical-align: middle;
  }

  h5.waystone-popup-address {
    margin: 0 0 8px 0;
    font-size: 10px;
    font-weight: 400;
    color: var(--ws-popup-text-muted, #8b949e) !important;
    line-height: 1.4;
    display: block;
  }

  .waystone-popup-tags {
    margin-top: 14px;
    margin-bottom: 2px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .waystone-popup-tag {
    display: inline-flex;
    align-items: center;
    background: var(--ws-popup-tag-background, rgba(139, 148, 158, 0.15));
    color: var(--ws-popup-tag-text, #c9d1d9);
    font-size: 13px;
    border-radius: 5px;
    padding: 5px 12px;
    gap: 0;
    overflow: hidden;
  }

  /* Two-part pill: label has lighter bg, value has normal bg */
  .waystone-popup-tag:has(.waystone-popup-tag-label) {
    padding: 0;
    gap: 0;
  }

  .waystone-popup-tag-label {
    color: var(--ws-popup-text-muted, #6e7681);
    font-weight: 500;
    background: var(--ws-popup-tag-label-background, rgba(139, 148, 158, 0.08));
    padding: 5px 10px;
    border-radius: 5px 0 0 5px;
  }

  .waystone-popup-tag-value {
    background: var(--ws-popup-tag-background, rgba(139, 148, 158, 0.15));
    padding: 5px 10px;
    border-radius: 0 5px 5px 0;
  }

  .waystone-popup-actions {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid var(--ws-popup-divider, rgba(139, 148, 158, 0.2));
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .waystone-popup-actions-spacer {
    flex: 1;
  }

  .waystone-popup-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    text-decoration: none;
    transition: all 0.15s ease;
    color: var(--ws-popup-text-muted, #8b949e);
  }

  /* Icon button style (when SVG is provided) */
  .waystone-popup-action--icon {
    width: 28px;
    height: 28px;
    padding: 0;
  }

  .waystone-popup-action--icon:hover {
    background-color: var(--ws-popup-tag-background, rgba(139, 148, 158, 0.15));
  }

  .waystone-popup-action svg {
    width: 16px;
    height: 16px;
  }

  /* Text link style (fallback when no SVG) */
  .waystone-popup-action--text {
    color: var(--ws-popup-link-color, #58a6ff);
    font-size: 12px;
    padding: 4px 8px;
  }

  .waystone-popup-action--text:hover {
    filter: brightness(1.2);
    text-decoration: underline;
  }

  .waystone-popup-actions--listing {
    margin-top: 8px;
    padding-top: 0;
    border-top: none;
    justify-content: flex-start;
  }

  .waystone-popup-action--listing {
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
    padding: 0;
    color: var(--ws-popup-link-color, #58a6ff);
  }

  .waystone-popup-action--listing svg {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }

  .waystone-popup-footer-label {
    font-size: 10px;
    font-weight: 600;
    color: var(--ws-popup-text-muted, #6e7681);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  
  .waystone-popup-footer-label svg {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
  }

  /* Hover popup: lightweight preview that doesn't block clicks on the map */
  .waystone-popup-hover .maplibregl-popup-content,
  .waystone-popup-hover .mapboxgl-popup-content {
    pointer-events: none;
    min-width: 100px;
    padding: 8px 12px;
  }
`;
}

let stylesInjected = false;

/**
 * Inject styled popup CSS into document head (idempotent).
 * Returns true if styles were already injected or successfully injected.
 */
export function injectPopupStyles(): boolean {
  if (stylesInjected) return true;
  if (typeof document === 'undefined') return false;

  const existingStyle = document.getElementById(STYLE_ID);
  if (existingStyle) existingStyle.remove();

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = getPopupStylesCss().trim();
  document.head.appendChild(style);
  stylesInjected = true;
  return true;
}
