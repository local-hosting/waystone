import { BUILT_IN_THEMES, builtInThemeIds, type ColorScheme } from './index';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function schemeTokens(scheme: ColorScheme): Record<string, string> {
  const dark = scheme.background === 'dark';
  const text = scheme.roles.message;
  const muted = scheme.roles.meta;
  const accent = scheme.roles.accent;
  const border = scheme.roles.box;
  return {
    '--ws-key-color': accent,
    '--ws-control-background': rgba(scheme.surface, dark ? 0.72 : 0.82),
    '--ws-control-border': rgba(border, dark ? 0.55 : 0.45),
    '--ws-control-text': text,
    '--ws-control-icon-filter': dark ? 'invert(1) brightness(1.1) contrast(0.9)' : 'none',
    '--ws-control-hover-background': rgba(text, dark ? 0.08 : 0.06),
    '--ws-control-active-background': rgba(text, dark ? 0.12 : 0.1),
    '--ws-control-shadow': dark ? '0 2px 12px rgba(0, 0, 0, 0.2)' : '0 2px 12px rgba(0, 0, 0, 0.08)',
    '--ws-control-inset-highlight': dark
      ? 'inset 0 1px 0 rgba(255, 255, 255, 0.04)'
      : 'inset 0 1px 0 rgba(255, 255, 255, 0.5)',
    '--ws-placeholder-background': scheme.canvas,
    '--ws-placeholder-text': muted,
    '--ws-popup-background': scheme.surface,
    '--ws-popup-text': text,
    '--ws-popup-text-muted': muted,
    '--ws-popup-close-button': muted,
    '--ws-popup-tag-background': rgba(muted, dark ? 0.18 : 0.16),
    '--ws-popup-tag-label-background': rgba(muted, dark ? 0.1 : 0.1),
    '--ws-popup-tag-text': text,
    '--ws-popup-link-color': scheme.link,
    '--ws-popup-border': 'none',
    '--ws-popup-border-radius': '6px',
    '--ws-popup-shadow': 'none',
    '--ws-popup-divider': rgba(muted, dark ? 0.28 : 0.35),
    '--ws-primary-color': 'var(--ws-key-color)',
    '--ws-primary-stroke': accent,
    '--ws-focus-ring-color': text,
    '--ws-focus-shadow-color': dark ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.2)',
    '--ws-point-color': 'var(--ws-key-color)',
    '--ws-point-stroke-color': dark ? text : scheme.roles.module,
    '--ws-point-shadow-color': dark ? '#000000' : 'rgba(0, 0, 0, 0.3)',
    '--ws-point-opacity': '1',
    '--ws-point-glow-opacity': dark ? '0.4' : '0.35',
    '--ws-point-glow-hover-opacity': dark ? '0.75' : '0.5',
    '--ws-point-glow-focus-opacity': dark ? '0.5' : '0.4',
    '--ws-glow-blur': '0.5',
    '--ws-polygon-fill-color': 'var(--ws-key-color)',
    '--ws-polygon-stroke-color': dark ? scheme.canvas : '#ffffff',
    '--ws-polyline-color': 'var(--ws-key-color)',
    '--ws-h3-color': 'var(--ws-key-color)',
    '--ws-h3-stroke-color': accent,
    '--ws-isochrone-color': 'var(--ws-key-color)',
    '--ws-isochrone-stroke-color': accent,
    '--ws-marker-color': 'var(--ws-key-color)',
    '--ws-badge-dot-lighten': dark ? '0.45' : '0',
  };
}

function renderSchemeBlock(scheme: ColorScheme): string {
  const lines = Object.entries(schemeTokens(scheme)).map(
    ([token, value]) => `  ${token}: ${value};`,
  );
  return `ws-map.ws-theme-${scheme.id} {\n${lines.join('\n')}\n}`;
}

/** CSS class blocks for every built-in color scheme. */
export function renderSchemeCss(): string {
  const blocks = builtInThemeIds().map((id) => renderSchemeBlock(BUILT_IN_THEMES[id]));
  return `/* Built-in color schemes. Generated from src/ui/themes palettes. */\n\n${blocks.join('\n\n')}\n`;
}
