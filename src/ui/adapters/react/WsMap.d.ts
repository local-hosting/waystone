import { type HTMLAttributes, type ReactNode } from 'react';
import type { WsMapElement } from '../shared/types';
export type WsMapProps = HTMLAttributes<HTMLElement> & {
    children?: ReactNode;
};
/** Thin React wrapper around the ws-map custom element. */
export declare const WsMap: import("react").ForwardRefExoticComponent<HTMLAttributes<HTMLElement> & {
    children?: ReactNode;
} & import("react").RefAttributes<WsMapElement>>;
