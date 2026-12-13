import {
  replaceMapStyleImage,
  type MapStyleImageHost,
  type MapStyleImageOptions,
} from '../../utils/map-surface/map-style-images';

export type MapBadgeIconImageBinding = {
  id: string;
  load: () => Promise<unknown> | unknown;
  pixelRatio?: number;
  sdf?: boolean;
};

export type MapBadgeIconImageHost = MapStyleImageHost & {
  on?: (event: string, handler: (event: { id: string }) => void) => void;
  off?: (event: string, handler: (event: { id: string }) => void) => void;
};

function imageOptions(binding: MapBadgeIconImageBinding): MapStyleImageOptions {
  return {
    pixelRatio: binding.pixelRatio,
    sdf: binding.sdf,
  };
}

export async function loadMapBadgeIconImage(
  map: MapStyleImageHost,
  binding: MapBadgeIconImageBinding,
): Promise<void> {
  const id = binding.id.trim();
  if (!id) return;
  if (map.hasImage?.(id)) return;
  const image = await binding.load();
  if (image == null) return;
  replaceMapStyleImage(map, id, image, imageOptions(binding));
}

export async function loadMapBadgeIconImages(
  map: MapStyleImageHost,
  images: readonly MapBadgeIconImageBinding[],
): Promise<void> {
  for (const binding of images) {
    await loadMapBadgeIconImage(map, binding);
  }
}

/** Preload badge images and reload them when the style reports a missing image. */
export function bindMapBadgeIconImages(
  map: MapBadgeIconImageHost,
  images: readonly MapBadgeIconImageBinding[],
): () => void {
  const byId = new Map(images.map((binding) => [binding.id, binding]));

  const onMissing = (event: { id: string }): void => {
    const binding = byId.get(event.id);
    if (!binding) return;
    void loadMapBadgeIconImage(
      {
        ...map,
        hasImage: () => false,
      },
      binding,
    );
  };

  map.on?.('styleimagemissing', onMissing);
  void loadMapBadgeIconImages(map, images);

  return () => {
    map.off?.('styleimagemissing', onMissing);
  };
}
