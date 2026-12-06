/** Subscribe to dev HMR restore (after connected maps are unfrozen / collections refreshed). */
export declare function onWsMapsRestoredAfterViteHmr(listener: () => void): () => void;
/** Tear down live maps before a ws-map module HMR swap (releases WebGL). */
export declare function freezeWsMapsForViteHmr(root?: ParentNode): void;
/** Re-init maps that stayed in the document after module HMR (dispose freezes without reconnect). */
export declare function restoreConnectedWsMapsAfterViteHmr(root?: ParentNode): Promise<void>;
type ViteHotLike = {
    dispose: (cb: () => void) => void;
    accept: (cb: () => void) => void;
    on: (event: string, cb: () => void) => void;
};
/**
 * Debounced restore for Vue / app HMR that does not run waystone module `accept`.
 * Safe to call once per app entry (idempotent).
 */
export declare function scheduleWsMapRestoreOnViteAfterUpdate(hot: Pick<ViteHotLike, 'on'>): void;
/** Register dispose/accept handlers once per dev session. */
export declare function registerWsMapViteHmrHandlers(): void;
export {};
