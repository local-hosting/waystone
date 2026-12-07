import { describe, expect, it } from 'vitest';
import {
  findInsertBeforeLayer,
  datasetFillLayerId,
  listLayerIdsByPrefix,
  stackWsOutlineLayersAboveDatasetFill,
  stackLayersAboveAnchor,
} from '../../../utils/layer-stack';

describe('layer-stack', () => {
  it('listLayerIdsByPrefix returns matching layer ids', () => {
    const map = {
      getStyle: () => ({
        layers: [{ id: 'a' }, { id: 'ws-dataset-state-line' }, { id: 'b' }],
      }),
    };
    expect(listLayerIdsByPrefix(map, 'ws-dataset-')).toEqual(['ws-dataset-state-line']);
  });

  it('findInsertBeforeLayer skips layers when requested', () => {
    const map = {
      getStyle: () => ({
        layers: [
          { id: 'ws-dataset-state-line', type: 'line' },
          { id: 'ws-dataset-territory-fill', type: 'fill' },
          { id: 'venues', type: 'circle' },
        ],
      }),
    };
    expect(
      findInsertBeforeLayer(map, {
        skipLayer: (layer) => (layer.id ?? '').startsWith('ws-dataset-'),
        matchLayer: (layer) => layer.id === 'venues',
      })
    ).toBe('venues');
  });

  it('stackLayersAboveAnchor moves layers above anchor', () => {
    const order = ['platform-h3-grid-fill', 'ws-dataset-county-fill', 'venues', 'labels'];
    const map = {
      getStyle: () => ({ layers: order.map((id) => ({ id })) }),
      getLayer: (id: string) => (order.includes(id) ? {} : undefined),
      moveLayer: (id: string, before?: string) => {
        const from = order.indexOf(id);
        if (from < 0) return;
        order.splice(from, 1);
        const to = before ? order.indexOf(before) : order.length;
        order.splice(to >= 0 ? to : order.length, 0, id);
      },
    };

    stackLayersAboveAnchor(map, ['ws-dataset-county-fill'], 'platform-h3-grid-fill');
    expect(order.indexOf('ws-dataset-county-fill')).toBeGreaterThan(
      order.indexOf('platform-h3-grid-fill')
    );
    expect(order.indexOf('ws-dataset-county-fill')).toBeLessThan(order.indexOf('venues'));
  });

  it('stackWsOutlineLayersAboveDatasetFill stacks ws-dataset lines above fill', () => {
    const fillId = datasetFillLayerId('territory');
    const order = ['ws-dataset-state-line', fillId, 'ws-dataset-county-line', 'labels'];
    const map = {
      getStyle: () => ({ layers: order.map((id) => ({ id })) }),
      getLayer: (id: string) => (order.includes(id) ? {} : undefined),
      moveLayer: (id: string, before?: string) => {
        const from = order.indexOf(id);
        if (from < 0) return;
        order.splice(from, 1);
        const to = before ? order.indexOf(before) : order.length;
        order.splice(to >= 0 ? to : order.length, 0, id);
      },
    };

    stackWsOutlineLayersAboveDatasetFill(map, fillId);
    expect(order.indexOf('ws-dataset-state-line')).toBeGreaterThan(order.indexOf(fillId));
    expect(order.indexOf('ws-dataset-county-line')).toBeGreaterThan(order.indexOf(fillId));
    expect(order.indexOf(fillId)).toBeLessThan(order.indexOf('labels'));
  });
});
