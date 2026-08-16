import { adminOutlinePreset, refreshAdminOutlineForPreset, type AdminOutlinePresetKind } from './admin-outline-preset.js';
import type { OutlineLayerOps } from '@doppler-group/geokit/ui/layer-dataset-shared';

export function createOutlineOps(kind: AdminOutlinePresetKind): OutlineLayerOps {
  const preset = adminOutlinePreset(kind);
  return {
    add: preset.add as OutlineLayerOps['add'],
    applyPaint: preset.applyPaint as OutlineLayerOps['applyPaint'],
    remove: preset.remove,
    refresh: (map, features, config) => refreshAdminOutlineForPreset(map, features, config),
  };
}
