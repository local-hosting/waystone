import { describe, expect, it } from 'vitest';
import {
  provinceCodeFromName,
  provinceCodeFromPruid,
  provinceCodeFromShortCode,
  provincePruidFromCode,
} from '../../../../adapters/canada/provinces.js';

describe('canada provinces', () => {
  it('maps PRUID to province code', () => {
    expect(provinceCodeFromPruid('24')).toBe('qc');
    expect(provinceCodeFromPruid('35')).toBe('on');
  });

  it('maps province code to PRUID', () => {
    expect(provincePruidFromCode('qc')).toBe('24');
  });

  it('maps region names and short codes', () => {
    expect(provinceCodeFromName('Quebec')).toBe('qc');
    expect(provinceCodeFromShortCode('CA-QC')).toBe('qc');
  });
});
