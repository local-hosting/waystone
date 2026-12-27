import type { MapCamera, MapCameraMotion } from '../../camera';
import type { MapSessionIntent } from '../../../types/map-session';
import type { MapSessionContext } from '../map-session';
import { cloneMapCamera, resolvePortValue } from '../ports/map-persist-port';
import { persistMapCamera } from '../saved-map-camera';

type CameraIntent = Extract<MapSessionIntent, { type: `camera.${string}` }>;

function writeUrl(ctx: MapSessionContext, camera: MapCamera): void {
  ctx.ports.url?.writeCamera(cloneMapCamera(camera));
}

async function setCamera(
  ctx: MapSessionContext,
  camera: MapCamera,
  immediate: boolean | undefined,
  source: 'ui' | 'url' | 'persistence',
  duration?: number,
  easing?: MapCameraMotion,
): Promise<void> {
  await ctx.runtime.execute(
    {
      type: 'camera.set',
      camera: cloneMapCamera(camera),
      immediate,
      ...(duration && duration > 0 ? { duration } : {}),
      ...(easing ? { easing } : {}),
    },
    { source },
  );
}

export async function applyCameraIntent(
  ctx: MapSessionContext,
  intent: CameraIntent,
): Promise<void> {
  switch (intent.type) {
    case 'camera.move':
      await setCamera(ctx, intent.camera, intent.immediate, 'ui', intent.duration, intent.easing);
      writeUrl(ctx, ctx.runtime.getSnapshot().camera);
      return;
    case 'camera.sync': {
      const document = ctx.runtime.getSnapshot();
      ctx.runtime.syncFromProvider(
        {
          ...document,
          camera: cloneMapCamera(intent.camera),
          viewport:
            intent.viewport === undefined
              ? document.viewport
              : (intent.viewport ?? document.viewport),
        },
        { source: 'ui' },
      );
      writeUrl(ctx, intent.camera);
      return;
    }
    case 'camera.save': {
      const camera = cloneMapCamera(ctx.runtime.getSnapshot().camera);
      await persistMapCamera(ctx.ports.persist, ctx.mapId, camera, (saved) => {
        ctx.setSavedCamera(saved);
      });
      return;
    }
    case 'camera.revert': {
      const saved = ctx.getSavedCamera();
      if (!saved) return;
      await setCamera(ctx, saved, true, 'persistence');
      writeUrl(ctx, saved);
      return;
    }
    case 'camera.focus': {
      const current = ctx.runtime.getSnapshot().camera;
      const camera: MapCamera = {
        center: [intent.coordinates[0], intent.coordinates[1]],
        zoom: intent.options?.zoom ?? ctx.focus.zoom ?? current.zoom,
        pitch: intent.options?.pitch ?? current.pitch,
        bearing: intent.options?.bearing ?? current.bearing,
        at: Date.now(),
      };
      if (intent.options?.pitch === undefined && ctx.focus.pitch !== undefined) {
        camera.pitch = ctx.focus.pitch;
      }
      if (intent.options?.bearing === undefined && ctx.focus.bearing !== undefined) {
        camera.bearing = ctx.focus.bearing;
      }
      await setCamera(ctx, camera, intent.options?.immediate, 'ui');
      writeUrl(ctx, camera);
      return;
    }
    case 'camera.restore': {
      const loaded = ctx.ports.persist
        ? await resolvePortValue(ctx.ports.persist.loadCamera(ctx.mapId))
        : null;
      const fromUrl = ctx.ports.url?.readCamera() ?? null;
      const next = fromUrl ?? loaded;
      if (loaded) ctx.setSavedCamera(cloneMapCamera(loaded));
      else if (next) ctx.setSavedCamera(cloneMapCamera(next));
      if (!next) return;
      await setCamera(ctx, next, true, fromUrl ? 'url' : 'persistence');
      return;
    }
    default: {
      const unreachable: never = intent;
      throw new Error(`Unknown camera intent: ${JSON.stringify(unreachable)}`);
    }
  }
}
