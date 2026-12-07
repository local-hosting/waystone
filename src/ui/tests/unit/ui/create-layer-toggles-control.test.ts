/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi } from 'vitest';
import { createLayerTogglesControl } from '../../../components/controls/create-layer-toggles-control';

describe('createLayerTogglesControl', () => {
  it('stacks terrain, saved scope, inner H3, and outer H3 in one ctrl-group', () => {
    const mapEl = document.createElement('div');
    const control = createLayerTogglesControl({ getMapElement: () => mapEl });
    const root = control.onAdd({});
    expect(root.querySelectorAll('button')).toHaveLength(4);
    const buttons = [...root.querySelectorAll('button')] as HTMLButtonElement[];
    expect(buttons[0]?.classList.contains('maplibregl-ctrl-terrain')).toBe(true);
    expect(buttons[1]?.classList.contains('ws-ctrl-saved-scope')).toBe(true);
    expect(buttons[2]?.classList.contains('ws-ctrl-inner-h3')).toBe(true);
    expect(buttons[3]?.classList.contains('ws-ctrl-outer-h3')).toBe(true);
  });

  it('dispatches toggle ids independently', () => {
    const mapEl = document.createElement('div');
    mapEl.setAttribute('terrain-enabled', 'false');
    mapEl.setAttribute('saved-scope-enabled', 'true');
    mapEl.setAttribute('h3-inner-enabled', 'true');
    mapEl.setAttribute('h3-outer-enabled', 'true');
    const onChange = vi.fn();
    const control = createLayerTogglesControl({ getMapElement: () => mapEl, onChange });
    const buttons = [...control.onAdd({}).querySelectorAll('button')] as HTMLButtonElement[];

    buttons[1]?.click();
    expect(onChange).toHaveBeenCalledWith('savedScope', false);
    buttons[2]?.click();
    expect(onChange).toHaveBeenCalledWith('innerH3', false);
    buttons[3]?.click();
    expect(onChange).toHaveBeenCalledWith('outerH3', false);
    buttons[0]?.click();
    expect(onChange).toHaveBeenCalledWith('terrain', true);
  });
});