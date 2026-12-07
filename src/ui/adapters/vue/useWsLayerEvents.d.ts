import { type Ref } from 'vue';
export type WsLayerEventHandlers = Record<string, (event: Event) => void>;
/**
 * Bind events on a descendant ws-layer (or other element) inside a root ref.
 * Rebinds when root or selector changes.
 */
export declare function useWsLayerEvents(root: Ref<HTMLElement | null>, selector: string, handlers: WsLayerEventHandlers): void;
