/** Subscribe to dev HMR restore (after connected maps are unfrozen / collections refreshed). */
export declare function onGkMapsRestoredAfterViteHmr(listener: () => void): () => void;
/** Tear down live maps before a gk-map module HMR swap (releases WebGL). */
export declare function freezeGkMapsForViteHmr(root?: ParentNode): void;
/** Re-init maps that stayed in the document after module HMR (dispose freezes without reconnect). */
export declare function restoreConnectedGkMapsAfterViteHmr(root?: ParentNode): Promise<void>;
type ViteHotLike = {
    dispose: (cb: () => void) => void;
    accept: (cb: () => void) => void;
    on: (event: string, cb: () => void) => void;
};
/**
 * Debounced restore for Vue / app HMR that does not run waystone module `accept`.
 * Safe to call once per app entry (idempotent).
 */
export declare function scheduleGkMapRestoreOnViteAfterUpdate(hot: Pick<ViteHotLike, 'on'>): void;
/** Register dispose/accept handlers once per dev session. */
export declare function registerGkMapViteHmrHandlers(): void;
export {};
