import type { WsH3PaintAttributes } from './sync-ws-map-child-attributes';

/** Scope ring line width (committed / tentative / live outer). */
export const WS_H3_SCOPE_OUTER_STROKE_WIDTH = 2;
export const WS_H3_SCOPE_LIVE_OUTER_STROKE_WIDTH = 2.5;
export const WS_H3_SCOPE_INNER_STROKE_WIDTH = 0;

const WS_H3_SCOPE_OUTER_STROKE_ALPHA = 0.16;
const WS_H3_SCOPE_INNER_STROKE_ALPHA = 0.3;

const WS_H3_SCOPE_COMMITTED_INNER_FILL_OPACITY = { light: 0.4, dark: 0.36 } as const;
const WS_H3_SCOPE_TENTATIVE_INNER_FILL_OPACITY = { light: 0.38, dark: 0.34 } as const;
const WS_H3_SCOPE_LIVE_INNER_FILL_OPACITY = { light: 0.32, dark: 0.28 } as const;

function scopeInnerFillOpacity(
  theme: string,
  table: { light: number; dark: number },
): number {
  return table[theme === 'dark' ? 'dark' : 'light'];
}

function hexRgbWithAlpha(hex: string, alpha: number): string {
  const normalized = hex.trim();
  const long = normalized.match(/^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/);
  const short = normalized.match(/^#([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])$/);
  const expand = (h: string) => (h.length === 1 ? h + h : h);
  const parts = long ?? short;
  if (!parts) return normalized;
  const r = parseInt(expand(parts[1]), 16);
  const g = parseInt(expand(parts[2]), 16);
  const b = parseInt(expand(parts[3]), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Semi-transparent outline for outer pan-lock / scope hex rings. */
export function wsH3ScopeOuterStrokeColor(strokeHex: string): string {
  return hexRgbWithAlpha(strokeHex, WS_H3_SCOPE_OUTER_STROKE_ALPHA);
}

/** Softer outline for inner scope hex (nested inside the outer ring). */
export function wsH3ScopeInnerStrokeColor(strokeHex: string): string {
  return hexRgbWithAlpha(strokeHex, WS_H3_SCOPE_INNER_STROKE_ALPHA);
}

const THEME_H3_COLOR_FALLBACK = {
  light: '#04a86d',
  dark: '#3dd69a',
} as const;

export function resolveWsH3StrokeColor(theme: string, accentHex?: string | null): string {
  const hex = accentHex?.trim();
  if (hex && /^#[0-9a-fA-F]{3,8}$/.test(hex)) return hex;
  return THEME_H3_COLOR_FALLBACK[theme === 'dark' ? 'dark' : 'light'];
}

const COMMITTED_SCOPE_ORANGE = {
  light: { fill: '#fb923c', stroke: '#ea580c' },
  dark: { fill: '#fdba74', stroke: '#f97316' },
} as const;

function committedScopeOrange(theme: string): { fill: string; stroke: string } {
  return COMMITTED_SCOPE_ORANGE[theme === 'dark' ? 'dark' : 'light'];
}

/** Inner geo-scope hex (`ws-h3` on the locker cell). */
export function coreWsH3PaintForTheme(
  theme: string,
  _accentHex?: string | null,
): WsH3PaintAttributes {
  const { fill, stroke } = committedScopeOrange(theme);
  return {
    color: fill,
    opacity: scopeInnerFillOpacity(theme, WS_H3_SCOPE_COMMITTED_INNER_FILL_OPACITY),
    strokeColor: wsH3ScopeInnerStrokeColor(stroke),
    strokeWidth: WS_H3_SCOPE_INNER_STROKE_WIDTH,
  };
}

/** Outer pan-lock region — see `mapCameraScopeH3Cells` / `panLockH3CellFromMapCamera`. */
export function outerRegionWsH3PaintForTheme(
  theme: string,
  _accentHex?: string | null,
): WsH3PaintAttributes {
  const { fill, stroke } = committedScopeOrange(theme);
  return {
    color: fill,
    opacity: 0.05,
    strokeColor: wsH3ScopeOuterStrokeColor(stroke),
    strokeWidth: WS_H3_SCOPE_OUTER_STROKE_WIDTH,
  };
}

const TENTATIVE_SCOPE_GRAY = {
  light: { fill: '#d4d4d4', stroke: '#a3a3a3' },
  dark: { fill: '#525252', stroke: '#737373' },
} as const;

function tentativeScopeColors(theme: string): { fill: string; stroke: string } {
  return TENTATIVE_SCOPE_GRAY[theme === 'dark' ? 'dark' : 'light'];
}

/** Save-hover preview — inner hex. */
export function tentativeInnerWsH3PaintForTheme(theme: string): WsH3PaintAttributes {
  const { fill, stroke } = tentativeScopeColors(theme);
  return {
    color: fill,
    opacity: scopeInnerFillOpacity(theme, WS_H3_SCOPE_TENTATIVE_INNER_FILL_OPACITY),
    strokeColor: wsH3ScopeInnerStrokeColor(stroke),
    strokeWidth: WS_H3_SCOPE_INNER_STROKE_WIDTH,
  };
}

/** Save-hover preview — outer pan-lock hex. */
export function tentativeOuterWsH3PaintForTheme(theme: string): WsH3PaintAttributes {
  const { fill, stroke } = tentativeScopeColors(theme);
  return {
    color: fill,
    opacity: theme === 'dark' ? 0.28 : 0.34,
    strokeColor: wsH3ScopeOuterStrokeColor(stroke),
    strokeWidth: WS_H3_SCOPE_OUTER_STROKE_WIDTH,
  };
}

/** Live pan scope — outer hex matching locker-bar inspect title (`MAP_VIEW_SCOPE_LIVE`). */
export function liveScopeOuterWsH3PaintForTheme(
  theme: string,
  accentHex?: string | null,
): WsH3PaintAttributes {
  const strokeColor = resolveWsH3StrokeColor(theme, accentHex);
  return {
    color: strokeColor,
    opacity: theme === 'dark' ? 0.2 : 0.24,
    strokeColor: wsH3ScopeOuterStrokeColor(strokeColor),
    strokeWidth: WS_H3_SCOPE_LIVE_OUTER_STROKE_WIDTH,
  };
}

/** Live pan scope — inner hex (fill only; outer carries the outline). */
export function liveScopeInnerWsH3PaintForTheme(
  theme: string,
  accentHex?: string | null,
): WsH3PaintAttributes {
  const outer = liveScopeOuterWsH3PaintForTheme(theme, accentHex);
  return {
    ...outer,
    strokeWidth: 0,
    opacity: scopeInnerFillOpacity(theme, WS_H3_SCOPE_LIVE_INNER_FILL_OPACITY),
  };
}