/**
 * Carry app-owned sources/layers across a basemap `setStyle` so theme swaps
 * do not drop venues, selection badges, hover clones, etc.
 */

import { readMapStyleLoaded } from '../../../../utils/map-surface/map-style-document'

export type StyleOverlaySpec = {
  sources?: Record<string, unknown>
  layers?: Array<{ id: string; source?: string; [key: string]: unknown }>
  [key: string]: unknown
}

/** `ws-h3` scope previews — not durable app overlays across `setStyle`. */
export function isEphemeralWsH3StyleOverlayId(id: string): boolean {
  return /^h3-cell(?:-|$)/.test(id)
}

/**
 * Merge previous custom overlays into the next basemap style.
 * Anything whose id is not already in `nextStyle` is treated as app-owned.
 */
export function preserveCustomStyleOverlays(
  previousStyle: StyleOverlaySpec | null | undefined,
  nextStyle: StyleOverlaySpec,
): StyleOverlaySpec {
  if (!previousStyle) return nextStyle

  const nextSources = { ...(nextStyle.sources ?? {}) }
  const nextSourceIds = new Set(Object.keys(nextSources))
  for (const [id, source] of Object.entries(previousStyle.sources ?? {})) {
    if (isEphemeralWsH3StyleOverlayId(id)) continue
    if (!nextSourceIds.has(id)) nextSources[id] = source
  }

  const nextLayers = [...(nextStyle.layers ?? [])]
  const nextLayerIds = new Set(nextLayers.map((layer) => layer.id))
  for (const layer of previousStyle.layers ?? []) {
    if (isEphemeralWsH3StyleOverlayId(layer.id)) continue
    const source = typeof layer.source === 'string' ? layer.source : ''
    if (source && isEphemeralWsH3StyleOverlayId(source)) continue
    if (!nextLayerIds.has(layer.id)) nextLayers.push(layer)
  }

  return {
    ...nextStyle,
    sources: nextSources,
    layers: nextLayers,
  }
}

/** Options bag for MapLibre / MapTiler `setStyle` theme swaps. */
export function mapStyleSwapOptions(): {
  diff: false
  transformStyle: (
    previous: StyleOverlaySpec | undefined,
    next: StyleOverlaySpec,
  ) => StyleOverlaySpec
} {
  return {
    // MapTiler's bundled GL still throws Unimplemented: setSprite on incremental diffs
    // when light/dark basemaps differ only by sprite/glyphs; full swap is the fallback anyway.
    diff: false,
    transformStyle: (previous, next) => preserveCustomStyleOverlays(previous, next),
  }
}

export type MapStyleSettable = {
  getStyle?: () => StyleOverlaySpec | null | undefined
  isStyleLoaded?: () => boolean
  once?: (event: string, handler: () => void) => unknown
  setStyle?: (style: unknown, options?: object) => void
}

/**
 * MapLibre rejects incremental setStyle calls while the initial style is still
 * loading. Wait for style.load, then commit a full, overlay-preserving swap.
 */
export function setMapStyleOnceReady(
  map: MapStyleSettable | null | undefined,
  nextStyle: string | StyleOverlaySpec,
  beforeSet?: () => void,
): void {
  if (!map?.setStyle) return

  const commit = () => {
    beforeSet?.()
    let previous: StyleOverlaySpec | null = null
    if (typeof map.getStyle === 'function') {
      try {
        previous = map.getStyle() ?? null
      } catch {
        previous = null
      }
    }
    const merged = styleWithPreservedOverlays(previous, nextStyle)
    map.setStyle!(merged, mapStyleSwapOptions())
  }

  let loaded = true
  try {
    loaded = typeof map.isStyleLoaded !== 'function' || readMapStyleLoaded(map)
  } catch {
    loaded = false
  }

  // A parsed style can stay "unloaded" when a sprite or tile source never
  // finishes. Theme swaps still replace that document. Wait only when no
  // style exists yet, because setStyle during first parse can be rejected.
  if (!loaded && !styleDocumentReady(map)) {
    if (typeof map.once === 'function') {
      map.once('style.load', commit)
      return
    }
    setTimeout(commit, 0)
    return
  }

  commit()
}

function styleDocumentReady(map: MapStyleSettable): boolean {
  try {
    const style = map.getStyle?.()
    return Array.isArray(style?.layers) && style.layers.length > 0
  } catch {
    return false
  }
}

/**
 * MapTiler's `setStyle` often ignores `transformStyle`. When the next style is already
 * an object, merge overlays from `previous` up front so venues never flash away.
 * URL/string styles still rely on `transformStyle` + remount safety nets.
 */
export function styleWithPreservedOverlays(
  previousStyle: StyleOverlaySpec | null | undefined,
  nextStyle: string | StyleOverlaySpec
): string | StyleOverlaySpec {
  if (typeof nextStyle === 'string') return nextStyle
  return preserveCustomStyleOverlays(previousStyle, nextStyle)
}

/** True when an app overlay source+layer survived a basemap style swap. */
export function mapHasOverlay(
  map:
    | {
        getSource?: (id: string) => unknown
        getLayer?: (id: string) => unknown
      }
    | null
    | undefined,
  sourceId: string | null | undefined,
  layerId: string | null | undefined,
): boolean {
  if (!map || !sourceId || !layerId) return false
  return Boolean(map.getSource?.(sourceId) && map.getLayer?.(layerId))
}
