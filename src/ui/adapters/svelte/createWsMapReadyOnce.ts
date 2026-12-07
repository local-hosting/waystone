import {
  onWsMapReadyOnce,
  type WsMapReadyOnceOptions,
} from '../shared/map-document-events';

export type CreateWsMapReadyOnceOptions = WsMapReadyOnceOptions & {
  getEnabled?: () => boolean;
};

/** First ws-map-ready (optional filter + timeout). */
export function createWsMapReadyOnce(options: CreateWsMapReadyOnceOptions) {
  let cleanup: (() => void) | null = null;

  return {
    start() {
      this.stop();
      if (options.getEnabled?.() === false) return;
      cleanup = onWsMapReadyOnce(options);
    },
    stop() {
      cleanup?.();
      cleanup = null;
    },
    destroy() {
      this.stop();
    },
  };
}
