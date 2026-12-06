import { type DocumentEventBinding } from '../shared/document-events';
/** Register document/window listeners; call stop() from onDestroy. */
export declare function createWsDocumentEvents(bindings: DocumentEventBinding[] | (() => DocumentEventBinding[])): {
    start(): void;
    stop(): void;
    destroy(): void;
};
