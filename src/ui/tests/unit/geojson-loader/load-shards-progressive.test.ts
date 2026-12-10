import { describe, expect, it, vi } from 'vitest'
import { loadFeatureCollectionShardsForH3Cells } from '../../../geojson-loader/shard-loader'

describe('loadFeatureCollectionShardsForH3Cells progressive merge', () => {
  it('invokes onShardMerged as each shard resolves, not only after all fetches', async () => {
    const order: string[] = []
    let releaseSlow: () => void = () => {}
    const slowReady = new Promise<void>((resolve) => {
      releaseSlow = resolve
    })

    const target = new Map<string, GeoJSON.Feature>()
    const pending = loadFeatureCollectionShardsForH3Cells({
      cellIds: ['fast', 'slow'],
      target,
      replace: true,
      getFeatureId: (feature) => String(feature.id ?? ''),
      fetchShard: async (cellId) => {
        if (cellId === 'slow') await slowReady
        return {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              id: cellId,
              properties: {},
              geometry: { type: 'Point', coordinates: [0, 0] },
            },
          ],
        }
      },
      onShardMerged: ({ cellId }) => {
        order.push(cellId)
      },
    })

    await vi.waitFor(() => {
      expect(order).toEqual(['fast'])
    })
    expect(target.has('fast')).toBe(true)
    expect(target.has('slow')).toBe(false)

    releaseSlow()
    await pending
    expect(order).toEqual(['fast', 'slow'])
    expect(target.size).toBe(2)
  })
})
