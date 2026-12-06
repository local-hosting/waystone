import { describe, expect, it, vi } from 'vitest'

import { removeEphemeralWsH3LayersFromMap } from '../../../utils/map-surface/remove-ephemeral-ws-h3-map-layers'

describe('removeEphemeralWsH3LayersFromMap', () => {
  it('removes orphaned ws-h3 fill/line layers and geojson sources', () => {
    const removedLayers: string[] = []
    const removedSources: string[] = []
    const layers = [
      { id: 'water', type: 'fill', source: 'basemap' },
      { id: 'h3-cell-fill-dead', type: 'fill', source: 'h3-cell-dead' },
      { id: 'h3-cell-line-dead', type: 'line', source: 'h3-cell-dead' },
      { id: 'canvas-venues-point', type: 'circle', source: 'canvas-venues' },
    ]
    const sources: Record<string, unknown> = {
      basemap: { type: 'vector' },
      'h3-cell-dead': { type: 'geojson' },
      'h3-cell-orphan-source-only': { type: 'geojson' },
      'canvas-venues': { type: 'geojson' },
    }
    const map = {
      getStyle: () => ({ layers, sources }),
      getLayer: (id: string) =>
        id === 'h3-cell-fill-dead' || id === 'h3-cell-line-dead' ? {} : undefined,
      getSource: (id: string) => (id in sources ? {} : undefined),
      removeLayer: vi.fn((id: string) => {
        removedLayers.push(id)
      }),
      removeSource: vi.fn((id: string) => {
        removedSources.push(id)
      }),
    }

    removeEphemeralWsH3LayersFromMap(map)

    expect(removedLayers).toEqual(['h3-cell-line-dead', 'h3-cell-fill-dead'])
    expect(removedSources).toEqual(
      expect.arrayContaining(['h3-cell-dead', 'h3-cell-orphan-source-only']),
    )
    expect(removedSources).not.toContain('canvas-venues')
  })

  it('no-ops when map has no style helpers', () => {
    expect(() => removeEphemeralWsH3LayersFromMap(null)).not.toThrow()
    expect(() => removeEphemeralWsH3LayersFromMap({})).not.toThrow()
  })

  it('no-ops when style is not loaded', () => {
    const removeLayer = vi.fn()
    const map = {
      isStyleLoaded: () => false,
      getStyle: () => {
        throw new Error('Style is not done loading')
      },
      removeLayer,
      removeSource: vi.fn(),
    }
    expect(() => removeEphemeralWsH3LayersFromMap(map)).not.toThrow()
    expect(removeLayer).not.toHaveBeenCalled()
  })
})