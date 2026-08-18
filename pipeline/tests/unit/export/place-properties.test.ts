import { describe, expect, it } from 'vitest';
import {
  cdnPlaceDivisionCode,
  cdnPlaceDivisionKind,
  normalizeCdnPlaceProperties,
  withCanadaPlaceDivisionCode,
  withUsPlaceStateCode,
} from '../../../../host/types/place-properties.js';

describe('place-properties', () => {
  it('labels Canadian provinces separately from US states', () => {
    const props = withCanadaPlaceDivisionCode('nb', {
      name: 'Bas-Caraquet',
      geoid: '1315027',
      placefp: '15027',
    });
    expect(props).toEqual({
      name: 'Bas-Caraquet',
      geoid: '1315027',
      placefp: '15027',
      province: 'nb',
    });
    expect(cdnPlaceDivisionCode(props)).toBe('nb');
    expect(cdnPlaceDivisionKind(props)).toBe('province');
  });

  it('labels Canadian territories separately from provinces', () => {
    const props = withCanadaPlaceDivisionCode('yt', {
      name: 'Whitehorse',
      geoid: '6001006',
      placefp: '01006',
    });
    expect(props.territory).toBe('yt');
    expect(props.province).toBeUndefined();
    expect(cdnPlaceDivisionKind(props)).toBe('territory');
  });

  it('keeps US state codes on state field', () => {
    const props = withUsPlaceStateCode('tx', {
      name: 'Austin',
      geoid: '4805000',
      placefp: '05000',
    });
    expect(props.state).toBe('tx');
    expect(cdnPlaceDivisionKind(props)).toBe('state');
  });

  it('normalizes legacy CA shards that still used state', () => {
    const props = normalizeCdnPlaceProperties(
      {
        name: 'Bas-Caraquet',
        geoid: '1315027',
        placefp: '15027',
        state: 'nb',
      },
      { country: 'ca' }
    );
    expect(props?.province).toBe('nb');
    expect(props?.state).toBeUndefined();
  });
});
