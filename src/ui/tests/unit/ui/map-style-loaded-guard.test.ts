import { describe, expect, it, vi } from 'vitest'
import { isMapStyleLoaded, isMapUsable } from '../../../utils/map-surface/map-utils'
import { ensureValidMapStyleAfterLoad } from '../../../components/elements/map/style/map-style'
import { mapControlSurfaceReady } from '../../../components/map-control-ops'

function mapWithoutStyleDocument() {
  const isStyleLoaded = vi.fn(() => {
    throw new Error('There is no style added to the map.')
  })
  return {
    isStyleLoaded,
    getStyle: () => null,
    setStyle: vi.fn(),
    once: vi.fn(),
    getCanvas: () => ({}),
  }
}

describe('map style loaded guard', () => {
  it('isMapStyleLoaded skips isStyleLoaded when no style document exists', () => {
    const map = mapWithoutStyleDocument()
    expect(isMapStyleLoaded(map as never)).toBe(false)
    expect(map.isStyleLoaded).not.toHaveBeenCalled()
  })

  it('isMapUsable skips isStyleLoaded when no style document exists', () => {
    const map = mapWithoutStyleDocument()
    expect(isMapUsable(map as never)).toBe(false)
    expect(map.isStyleLoaded).not.toHaveBeenCalled()
  })

  it('ensureValidMapStyleAfterLoad skips isStyleLoaded when no style document exists', () => {
    const map = mapWithoutStyleDocument()
    ensureValidMapStyleAfterLoad(map, '', () => undefined)
    expect(map.isStyleLoaded).not.toHaveBeenCalled()
    expect(map.once).toHaveBeenCalledWith('load', expect.any(Function))
  })

  it('mapControlSurfaceReady skips isStyleLoaded when no style document exists', () => {
    const map = mapWithoutStyleDocument()
    expect(mapControlSurfaceReady(map)).toBe(true)
    expect(map.isStyleLoaded).not.toHaveBeenCalled()
  })
})
