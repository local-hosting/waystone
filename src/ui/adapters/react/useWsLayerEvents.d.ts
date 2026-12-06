export type WsLayerEventHandlers = Record<string, (event: Event) => void>;
/** Bind events on a descendant ws-layer inside a root element. */
export declare function useWsLayerEvents(root: HTMLElement | null, selector: string, handlers: WsLayerEventHandlers): void;
