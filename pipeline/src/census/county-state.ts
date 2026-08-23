import { FIPS_TO_STATE } from '../census/fips-to-state.js';

export function stateAbbrFromCountyFips(fips: string): string | null {
  const fp = String(fips).padStart(5, '0');
  const abbr = FIPS_TO_STATE[fp.slice(0, 2)];
  return abbr ? abbr.toLowerCase() : null;
}
