import type { MapSelection } from '../../map-runtime';
import type { MapSessionIntent } from '../../../types/map-session';
import type { MapSessionContext } from '../map-session';
import { cloneMapSelection, resolvePortValue } from '../ports/map-persist-port';
import { identityMapSelection } from '../ports/map-selection-port';

type SelectionIntent = Extract<MapSessionIntent, { type: `selection.${string}` }>;

async function persistSelection(
  ctx: MapSessionContext,
  selection: MapSelection | null,
): Promise<void> {
  if (!ctx.ports.persist) return;
  await resolvePortValue(ctx.ports.persist.saveSelection(ctx.mapId, selection));
}

export async function applySelectionIntent(
  ctx: MapSessionContext,
  intent: SelectionIntent,
): Promise<void> {
  switch (intent.type) {
    case 'selection.hover':
      ctx.setHoverId(intent.id);
      return;
    case 'selection.select': {
      const resolved = ctx.ports.selection
        ? await resolvePortValue(ctx.ports.selection.resolve(intent.id, intent.kind))
        : identityMapSelection(intent.id, intent.kind, {
            coordinates: intent.coordinates,
            properties: intent.properties,
          });
      const selection: MapSelection = {
        id: resolved?.id ?? intent.id,
        kind: resolved?.kind ?? intent.kind,
        coordinates: intent.coordinates ?? resolved?.coordinates,
        properties: intent.properties ?? resolved?.properties,
      };
      await ctx.runtime.execute({ type: 'selection.set', selection }, { source: 'ui' });
      await persistSelection(ctx, selection);
      return;
    }
    case 'selection.clear':
      ctx.setHoverId(null);
      await ctx.runtime.execute({ type: 'selection.clear' }, { source: 'ui' });
      await persistSelection(ctx, null);
      return;
    case 'selection.restore': {
      if (!ctx.ports.persist) return;
      const loaded = await resolvePortValue(ctx.ports.persist.loadSelection(ctx.mapId));
      const selection = cloneMapSelection(loaded);
      await ctx.runtime.execute({ type: 'selection.set', selection }, { source: 'persistence' });
      return;
    }
    default: {
      const unreachable: never = intent;
      throw new Error(`Unknown selection intent: ${JSON.stringify(unreachable)}`);
    }
  }
}
