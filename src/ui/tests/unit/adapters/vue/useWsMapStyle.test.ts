import { describe, expect, it } from 'vitest';
import { effectScope, ref } from 'vue';
import { useWsMapStyle } from '../../../../adapters/vue/useWsMapStyle';
import type { WsMapElement } from '../../../../adapters/shared/types';

describe('useWsMapStyle', () => {
  it('sets map-style when style ref changes', async () => {
    const scope = effectScope();
    const el = document.createElement('ws-map') as WsMapElement;

    await scope.run(async () => {
      const mapElement = ref<WsMapElement | null>(el);
      const mapStyle = ref('maptiler://light');
      useWsMapStyle(mapElement, mapStyle);

      expect(el.getAttribute('map-style')).toBe('maptiler://light');

      mapStyle.value = 'maptiler://dark';
      await Promise.resolve();
      expect(el.getAttribute('map-style')).toBe('maptiler://dark');
    });

    scope.stop();
  });
});
