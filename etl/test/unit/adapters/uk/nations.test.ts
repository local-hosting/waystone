import { describe, expect, it } from 'vitest';
import { nationCodeFromCtry23cd, nationNameFromCode, UK_NATION_CODES } from '../../../../adapters/uk/nations.js';

describe('UK nations', () => {
  it('maps ONS CTRY23CD codes to nation slugs', () => {
    expect(nationCodeFromCtry23cd('E92000001')).toBe('eng');
    expect(nationCodeFromCtry23cd('S92000003')).toBe('sct');
    expect(nationCodeFromCtry23cd('W92000004')).toBe('wls');
    expect(nationCodeFromCtry23cd('N92000002')).toBe('nir');
  });

  it('names all four nations', () => {
    for (const code of UK_NATION_CODES) {
      expect(nationNameFromCode(code).length).toBeGreaterThan(0);
    }
    expect(nationNameFromCode('eng')).toBe('England');
  });
});
