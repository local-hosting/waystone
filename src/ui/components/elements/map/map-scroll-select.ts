/** Scroll-zoom stays off until the map is clicked or focused. */

const SELECTED_CLASS = 'ws-selected';

type ScrollZoomControl = {
  enable: () => void;
  disable: () => void;
};

type MapWithScrollZoom = {
  scrollZoom?: ScrollZoomControl;
};

type ScrollSelectBinding = {
  map: MapWithScrollZoom | null;
  onPointerDown: (event: PointerEvent) => void;
  onFocusIn: () => void;
  onFocusOut: (event: FocusEvent) => void;
  onWheel: (event: WheelEvent) => void;
};

const bindings = new WeakMap<HTMLElement, ScrollSelectBinding>();

/** Wheel zoom waits for selection unless `scroll-zoom="always"` or the map is not interactive. */
export function mapScrollZoomFollowsSelection(host: HTMLElement): boolean {
  if (host.getAttribute('interactive') === 'false') return false;
  const mode = host.getAttribute('scroll-zoom');
  return mode !== 'always' && mode !== 'on';
}

export function bindMapScrollZoom(host: HTMLElement, map: MapWithScrollZoom | null): void {
  if (!mapScrollZoomFollowsSelection(host)) {
    unbindMapScrollZoom(host);
    if (host.getAttribute('interactive') !== 'false') map?.scrollZoom?.enable();
    return;
  }

  let binding = bindings.get(host);
  if (!binding) {
    binding = {
      map,
      onPointerDown: (event: PointerEvent) => {
        host.classList.add(SELECTED_CLASS);
        applyScrollZoom(host, bindings.get(host)?.map ?? null);
        const target = event.target;
        if (target instanceof Element && target.closest('button, a, input, select, textarea')) return;
        host.focus({ preventScroll: true });
      },
      onFocusIn: () => {
        host.classList.add(SELECTED_CLASS);
        applyScrollZoom(host, bindings.get(host)?.map ?? null);
      },
      onFocusOut: (event: FocusEvent) => {
        const next = event.relatedTarget;
        if (next instanceof Node && host.contains(next)) return;
        host.classList.remove(SELECTED_CLASS);
        applyScrollZoom(host, bindings.get(host)?.map ?? null);
      },
      onWheel: (event: WheelEvent) => {
        if (host.classList.contains(SELECTED_CLASS)) return;
        event.stopPropagation();
      },
    };
    bindings.set(host, binding);
    if (host.tabIndex < 0) host.tabIndex = 0;
    // Capture: the canvas stops pointer events before they bubble.
    host.addEventListener('pointerdown', binding.onPointerDown, true);
    // Capture: map handlers stop focus events before they bubble.
    host.addEventListener('focusin', binding.onFocusIn, true);
    host.addEventListener('focusout', binding.onFocusOut, true);
    // Passive: only stopPropagation when unselected — never preventDefault.
    host.addEventListener('wheel', binding.onWheel, { capture: true, passive: true });
  }

  binding.map = map;
  applyScrollZoom(host, map);
}

export function unbindMapScrollZoom(host: HTMLElement): void {
  const binding = bindings.get(host);
  host.classList.remove(SELECTED_CLASS);
  if (!binding) return;
  host.removeEventListener('pointerdown', binding.onPointerDown, true);
  host.removeEventListener('focusin', binding.onFocusIn, true);
  host.removeEventListener('focusout', binding.onFocusOut, true);
  host.removeEventListener('wheel', binding.onWheel, { capture: true });
  bindings.delete(host);
}

function applyScrollZoom(host: HTMLElement, map: MapWithScrollZoom | null): void {
  const scrollZoom = map?.scrollZoom;
  if (!scrollZoom) return;
  if (host.classList.contains(SELECTED_CLASS)) scrollZoom.enable();
  else scrollZoom.disable();
}
