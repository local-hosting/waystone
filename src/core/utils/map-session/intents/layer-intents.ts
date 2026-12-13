import type { MapSessionIntent } from '../../../types/map-session';
import type { MapSessionContext } from '../map-session';

type LayerIntent = Extract<
  MapSessionIntent,
  { type: 'layer.setVisibility' | 'layer.upsert' | 'theme.set' | 'provider.set' }
>;

export async function applyLayerIntent(
  ctx: MapSessionContext,
  intent: LayerIntent,
): Promise<void> {
  switch (intent.type) {
    case 'layer.setVisibility':
      await ctx.runtime.execute(
        { type: 'layer.setVisibility', id: intent.id, visible: intent.visible },
        { source: 'ui' },
      );
      return;
    case 'layer.upsert':
      await ctx.runtime.execute(
        { type: 'layer.upsert', layer: { ...intent.layer } },
        { source: 'ui' },
      );
      return;
    case 'theme.set':
      await ctx.runtime.execute({ type: 'theme.set', theme: intent.theme }, { source: 'ui' });
      ctx.getView()?.applyTheme?.(intent.theme);
      return;
    case 'provider.set':
      await ctx.runtime.execute(
        { type: 'provider.set', provider: intent.provider },
        { source: 'ui' },
      );
      return;
    default: {
      const unreachable: never = intent;
      throw new Error(`Unknown layer intent: ${JSON.stringify(unreachable)}`);
    }
  }
}
