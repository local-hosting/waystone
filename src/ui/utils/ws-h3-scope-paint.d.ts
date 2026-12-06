import type { WsH3PaintAttributes } from './sync-ws-map-child-attributes';
/** Scope ring line width (committed / tentative / live outer). */
export declare const WS_H3_SCOPE_OUTER_STROKE_WIDTH = 2;
export declare const WS_H3_SCOPE_LIVE_OUTER_STROKE_WIDTH = 2.5;
export declare const WS_H3_SCOPE_INNER_STROKE_WIDTH = 0;
/** Semi-transparent outline for outer pan-lock / scope hex rings. */
export declare function wsH3ScopeOuterStrokeColor(strokeHex: string): string;
/** Softer outline for inner scope hex (nested inside the outer ring). */
export declare function wsH3ScopeInnerStrokeColor(strokeHex: string): string;
export declare function resolveWsH3StrokeColor(theme: string, accentHex?: string | null): string;
/** Inner geo-scope hex (`ws-h3` on the locker cell). */
export declare function coreWsH3PaintForTheme(theme: string, _accentHex?: string | null): WsH3PaintAttributes;
/** Outer pan-lock region — see `mapCameraScopeH3Cells` / `panLockH3CellFromMapCamera`. */
export declare function outerRegionWsH3PaintForTheme(theme: string, _accentHex?: string | null): WsH3PaintAttributes;
/** Save-hover preview — inner hex. */
export declare function tentativeInnerWsH3PaintForTheme(theme: string): WsH3PaintAttributes;
/** Save-hover preview — outer pan-lock hex. */
export declare function tentativeOuterWsH3PaintForTheme(theme: string): WsH3PaintAttributes;
/** Live pan scope — outer hex matching locker-bar inspect title (`MAP_VIEW_SCOPE_LIVE`). */
export declare function liveScopeOuterWsH3PaintForTheme(theme: string, accentHex?: string | null): WsH3PaintAttributes;
/** Live pan scope — inner hex (fill only; outer carries the outline). */
export declare function liveScopeInnerWsH3PaintForTheme(theme: string, accentHex?: string | null): WsH3PaintAttributes;
