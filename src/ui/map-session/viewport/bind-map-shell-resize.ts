import { safeResizeMap } from '../../utils/map-surface/map-utils';

export type MapShellResizeTarget = {
  clientWidth: number;
  clientHeight: number;
};

export type ResizableSessionMap = {
  resize?: () => void;
  getContainer?: () => HTMLElement | null;
};

/** Observe a map shell and resize the live map when layout changes. */
export function bindMapShellResize(
  shell: MapShellResizeTarget,
  getMap: () => ResizableSessionMap | null,
  hostElement?: HTMLElement | null,
): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;

  let frame: number | null = null;
  const resize = (): void => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = null;
      if (shell.clientWidth <= 0 || shell.clientHeight <= 0) return;
      const map = getMap();
      if (!map) return;
      const host = hostElement ?? (shell as unknown as HTMLElement);
      if (!safeResizeMap(map, host) && typeof map.resize === 'function') {
        try {
          map.resize();
        } catch {
          // Map may be mid-teardown or the shell may still be hidden.
        }
      }
    });
  };

  const observer = new ResizeObserver(resize);
  observer.observe(shell as unknown as Element);
  resize();

  return () => {
    observer.disconnect();
    if (frame !== null) cancelAnimationFrame(frame);
  };
}
