import { createElement, forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import type { WsMapElement } from '../shared/types';

export type WsMapProps = HTMLAttributes<HTMLElement> & {
  children?: ReactNode;
};

/** Thin React wrapper around the ws-map custom element. */
export const WsMap = forwardRef<WsMapElement, WsMapProps>(function WsMap(props, ref) {
  const { children, ...rest } = props;
  return createElement('ws-map', { ref, ...rest }, children);
});
