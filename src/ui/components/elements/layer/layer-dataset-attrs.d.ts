/**
 * Passthrough dataset attributes from gk-layer markup to mount functions.
 * Waystone forwards app-specific attrs without hardcoding product geography names.
 */
/** Standard gk-layer attributes — not forwarded to dataset mounts. */
export declare const CORE_GK_LAYER_ATTRS: Set<string>;
export declare function collectPassthroughDatasetAttrs(element: HTMLElement): Record<string, string>;
export declare function isPassthroughDatasetAttr(name: string): boolean;
