export type WsLayerEventHandlers = Record<string, (event: Event) => void>;
/** Bind events on a descendant ws-layer inside a root element. */
export declare function createWsLayerEvents(getRoot: () => HTMLElement | null, selector: string, handlers: WsLayerEventHandlers): {
    bind(): void;
    stop: () => void;
    destroy: () => void;
};
