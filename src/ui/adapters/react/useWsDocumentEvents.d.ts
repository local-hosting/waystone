import { type DocumentEventBinding } from '../shared/document-events';
/** Register document/window listeners with automatic cleanup. */
export declare function useWsDocumentEvents(bindings: DocumentEventBinding[] | (() => DocumentEventBinding[])): void;
