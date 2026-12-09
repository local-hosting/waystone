import { describe, expect, it } from 'vitest';
import { ensureIsochroneElementRegistered } from '../../../utils/isochrone-shape';

describe('Waystone isochrone registration', () => {
  it('registers the custom element on demand', async () => {
    expect(customElements.get('ws-isochrone')).toBeUndefined();

    await ensureIsochroneElementRegistered();

    expect(customElements.get('ws-isochrone')).toBeDefined();
  });
});
