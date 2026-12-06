import { describe, expect, it, vi } from 'vitest';
import { createApp, defineComponent, ref, type Ref } from 'vue';
import type { WsMapElement } from '../../../../adapters/shared/types';
import { useWsMap } from '../../../../adapters/vue/useWsMap';

function mountUseWsMap(elementRef: Ref<WsMapElement | null>) {
  let api!: ReturnType<typeof useWsMap>;
  const Comp = defineComponent({
    setup() {
      api = useWsMap(elementRef);
      return () => null;
    },
  });
  const app = createApp(Comp);
  const host = document.createElement('div');
  app.mount(host);
  return {
    api,
    teardown() {
      app.unmount();
      host.remove();
    },
  };
}

describe('useWsMap', () => {
  it('syncs ready state when the element already has a map (e.g. after Vue HMR)', () => {
    const hidePlaceholder = vi.fn();
    const existingMap = { id: 'map-1' };
    const el = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      getMap: () => existingMap,
      hidePlaceholder,
    } as unknown as WsMapElement;

    const elRef = ref<WsMapElement | null>(el);
    const ctx = mountUseWsMap(elRef);

    expect(ctx.api.isReady.value).toBe(true);
    expect(ctx.api.mapInstance.value).toStrictEqual(existingMap);
    expect(hidePlaceholder).toHaveBeenCalledOnce();

    ctx.teardown();
  });
});
