import type { MapSessionIntent } from '../../../types/map-session';
import type { MapSessionContext } from '../map-session';
import { applyCameraIntent } from './camera-intents';
import { applyLayerIntent } from './layer-intents';
import { applySelectionIntent } from './selection-intents';

export async function dispatchMapSessionIntent(
  ctx: MapSessionContext,
  intent: MapSessionIntent,
): Promise<void> {
  switch (intent.type) {
    case 'camera.move':
    case 'camera.sync':
    case 'camera.save':
    case 'camera.revert':
    case 'camera.focus':
    case 'camera.restore':
      await applyCameraIntent(ctx, intent);
      return;
    case 'selection.hover':
    case 'selection.select':
    case 'selection.clear':
    case 'selection.restore':
      await applySelectionIntent(ctx, intent);
      return;
    case 'layer.setVisibility':
    case 'layer.upsert':
    case 'theme.set':
    case 'provider.set':
      await applyLayerIntent(ctx, intent);
      return;
    case 'view.ready':
      ctx.setReady(intent.ready);
      return;
    case 'viewport.set': {
      const document = ctx.runtime.getSnapshot();
      ctx.runtime.syncFromProvider(
        {
          ...document,
          viewport: intent.viewport ?? undefined,
        },
        { source: 'ui' },
      );
      return;
    }
    default: {
      const unreachable: never = intent;
      throw new Error(`Unknown map session intent: ${JSON.stringify(unreachable)}`);
    }
  }
}
