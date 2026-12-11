import { describe, expect, it } from 'vitest';
import { createApp, defineComponent } from 'vue';
import { createMapSession } from '@local-hosting/waystone/core/map-session';
import { useWsMapSession } from '../../../adapters/vue/useWsMapSession';
import { createWsMapSession } from '../../../adapters/svelte/createWsMapSession';

describe('map session adapters', () => {
  it('keeps Vue session state in sync', async () => {
    const session = createMapSession({
      document: {
        id: 'vue-session',
        camera: { center: [0, 0], zoom: 2, pitch: 0, bearing: 0 },
        layers: {},
        sources: {},
      },
    });
    let api!: ReturnType<typeof useWsMapSession>;
    const Comp = defineComponent({
      setup() {
        api = useWsMapSession(session);
        return () => null;
      },
    });
    const app = createApp(Comp);
    const host = document.createElement('div');
    app.mount(host);
    await api.dispatch({ type: 'theme.set', theme: 'dark' });
    expect(api.state.value.theme).toBe('dark');
    app.unmount();
    host.remove();
    session.dispose();
  });

  it('keeps Svelte session state in sync', async () => {
    const session = createMapSession({
      document: {
        id: 'svelte-session',
        camera: { center: [0, 0], zoom: 2, pitch: 0, bearing: 0 },
        layers: {},
        sources: {},
      },
    });
    const adapter = createWsMapSession(session);
    const seen: string[] = [];
    const stop = adapter.state.subscribe((state) => {
      seen.push(state.theme);
    });
    await adapter.dispatch({ type: 'theme.set', theme: 'dark' });
    expect(adapter.state.get().theme).toBe('dark');
    expect(seen).toContain('dark');
    stop();
    adapter.dispose();
    session.dispose();
  });
});
