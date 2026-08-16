/**
 * Browser-safe state / H3 → GEOREF_US_REGIONS (no fs, path, or pipeline paths).
 */

import { stateAbbrFromH3Cell } from '../census/zip-to-state.js';
import type { GeorefUsRegionId } from '../types/georef-regions.js';

/** US state / DC FIPS (2-digit) → Doppler map region. */
const STATE_FIPS_TO_REGION: Record<string, GeorefUsRegionId> = {
  '09': 'northeast',
  '23': 'northeast',
  '25': 'northeast',
  '33': 'northeast',
  '44': 'northeast',
  '50': 'northeast',
  '34': 'northeast',
  '10': 'southeast',
  '11': 'southeast',
  '12': 'southeast',
  '13': 'southeast',
  '24': 'southeast',
  '37': 'southeast',
  '45': 'southeast',
  '51': 'southeast',
  '54': 'southeast',
  '01': 'south',
  '21': 'south',
  '28': 'south',
  '05': 'mid-south',
  '22': 'mid-south',
  '40': 'mid-south',
  '48': 'texas-la',
  '47': 'mid-south',
  '20': 'midwest',
  '29': 'midwest',
  '31': 'midwest',
  '38': 'midwest',
  '46': 'midwest',
  '17': 'great-lakes',
  '18': 'great-lakes',
  '26': 'great-lakes',
  '39': 'great-lakes',
  '55': 'great-lakes',
  '19': 'midwest',
  '27': 'midwest',
  '36': 'ny',
  '42': 'great-lakes',
  '08': 'west',
  '16': 'west',
  '30': 'west',
  '32': 'west',
  '35': 'west',
  '49': 'west',
  '56': 'west',
  '72': 'southeast',
  '04': 'west',
  '06': 'west',
  '41': 'northwest',
  '53': 'northwest',
  '02': 'northwest',
  '15': 'west',
};

/** USPS state / DC abbreviation → Census FIPS (2-digit). */
const STATE_ABBR_TO_FIPS: Record<string, string> = {
  al: '01', ak: '02', az: '04', ar: '05', ca: '06', co: '08', ct: '09', de: '10',
  dc: '11', fl: '12', ga: '13', hi: '15', id: '16', il: '17', in: '18', ia: '19',
  ks: '20', ky: '21', la: '22', me: '23', md: '24', ma: '25', mi: '26', mn: '27',
  ms: '28', mo: '29', mt: '30', ne: '31', nv: '32', nh: '33', nj: '34', nm: '35',
  ny: '36', nc: '37', nd: '38', oh: '39', ok: '40', or: '41', pa: '42', ri: '44',
  sc: '45', sd: '46', tn: '47', tx: '48', ut: '49', vt: '50', va: '51', wa: '53',
  wv: '54', wi: '55', wy: '56', pr: '72',
};

export function regionForStateFips(fips: string): GeorefUsRegionId {
  return STATE_FIPS_TO_REGION[fips] ?? 'midwest';
}

export function regionForStateAbbr(abbr: string): GeorefUsRegionId {
  const fips = STATE_ABBR_TO_FIPS[abbr.trim().toLowerCase()];
  return fips ? regionForStateFips(fips) : 'midwest';
}

export function regionForH3Cell(cellId: string): GeorefUsRegionId {
  const abbr = stateAbbrFromH3Cell(cellId);
  return abbr ? regionForStateAbbr(abbr) : 'midwest';
}
