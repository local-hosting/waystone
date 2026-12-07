import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import {
  buildWsMapDisplayAttrs,
  type WsMapDisplayConfig,
  type WsMapDisplayTheme,
} from '../../map-display';

export function useWsMapDisplayAttrs(
  config: MaybeRefOrGetter<WsMapDisplayConfig>,
  theme: MaybeRefOrGetter<WsMapDisplayTheme>,
) {
  return computed(() =>
    buildWsMapDisplayAttrs(toValue(config), toValue(theme)),
  );
}
