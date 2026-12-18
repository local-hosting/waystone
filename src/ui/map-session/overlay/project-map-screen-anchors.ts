export type MapScreenAnchorInput = {
  id: string;
  lng: number;
  lat: number;
};

export type MapScreenAnchor = {
  id: string;
  x: number;
  y: number;
  visible: boolean;
};

export type MapScreenAnchorHost = {
  project?: (lngLat: [number, number]) => { x: number; y: number };
  getContainer?: () => HTMLElement | { clientWidth: number; clientHeight: number } | null;
  on?: (event: string, handler: () => void) => void;
  off?: (event: string, handler: () => void) => void;
};

export function projectMapScreenAnchors(
  map: MapScreenAnchorHost,
  points: readonly MapScreenAnchorInput[],
  margin = 8,
): MapScreenAnchor[] {
  const container = map.getContainer?.() ?? null;
  const width = container?.clientWidth ?? 0;
  const height = container?.clientHeight ?? 0;
  const anchors: MapScreenAnchor[] = [];

  for (const point of points) {
    const projected = map.project?.([point.lng, point.lat]);
    if (!projected) continue;
    const visible =
      width > 0 &&
      height > 0 &&
      projected.x >= margin &&
      projected.y >= margin &&
      projected.x <= width - margin &&
      projected.y <= height - margin;
    anchors.push({
      id: point.id,
      x: projected.x,
      y: projected.y,
      visible,
    });
  }

  return anchors;
}

export function bindMapScreenAnchors(
  map: MapScreenAnchorHost,
  getPoints: () => readonly MapScreenAnchorInput[],
  onChange: (anchors: MapScreenAnchor[]) => void,
  margin = 8,
): () => void {
  const refresh = (): void => {
    onChange(projectMapScreenAnchors(map, getPoints(), margin));
  };
  map.on?.('move', refresh);
  map.on?.('moveend', refresh);
  map.on?.('resize', refresh);
  refresh();
  return () => {
    map.off?.('move', refresh);
    map.off?.('moveend', refresh);
    map.off?.('resize', refresh);
  };
}
