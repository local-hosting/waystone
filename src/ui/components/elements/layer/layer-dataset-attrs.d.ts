/**
 * Passthrough dataset attributes from ws-layer markup to mount functions.
 * Waystone forwards app-specific attrs without hardcoding product geography names.
 */
/** Standard ws-layer attributes — not forwarded to dataset mounts. */
export declare const CORE_WS_LAYER_ATTRS: Set<string>;
export declare function collectPassthroughDatasetAttrs(element: HTMLElement): Record<string, string>;
export declare function isPassthroughDatasetAttr(name: string): boolean;
