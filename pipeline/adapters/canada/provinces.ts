/** Statistics Canada PRUID → two-letter province/territory code. */
export const CANADA_PROVINCE_BY_PRUID: Record<string, string> = {
  '10': 'nl',
  '11': 'pe',
  '12': 'ns',
  '13': 'nb',
  '24': 'qc',
  '35': 'on',
  '46': 'mb',
  '47': 'sk',
  '48': 'ab',
  '59': 'bc',
  '60': 'yt',
  '61': 'nt',
  '62': 'nu',
};

/** Province codes only (excludes territories). */
export const CANADA_PROVINCE_ONLY_CODES = [
  'ab',
  'bc',
  'mb',
  'nb',
  'nl',
  'ns',
  'on',
  'pe',
  'qc',
  'sk',
] as const;

/** Territory codes only. */
export const CANADA_TERRITORY_CODES = ['yt', 'nt', 'nu'] as const;

/** All two-letter province/territory codes (sorted). */
export const CANADA_PROVINCE_CODES = [
  ...CANADA_PROVINCE_ONLY_CODES,
  ...CANADA_TERRITORY_CODES,
] as const;

export type CanadaProvinceCode = (typeof CANADA_PROVINCE_CODES)[number];

export type CanadaAdminDivisionKind = 'province' | 'territory';

export function canadaAdminDivisionKind(code: string): CanadaAdminDivisionKind {
  const normalized = code.trim().toLowerCase();
  if ((CANADA_TERRITORY_CODES as readonly string[]).includes(normalized)) return 'territory';
  return 'province';
}

export const CANADA_PROVINCE_NAMES: Record<string, string> = {
  nl: 'Newfoundland and Labrador',
  pe: 'Prince Edward Island',
  ns: 'Nova Scotia',
  nb: 'New Brunswick',
  qc: 'Quebec',
  on: 'Ontario',
  mb: 'Manitoba',
  sk: 'Saskatchewan',
  ab: 'Alberta',
  bc: 'British Columbia',
  yt: 'Yukon',
  nt: 'Northwest Territories',
  nu: 'Nunavut',
};

const NAME_TO_CODE = new Map<string, string>(
  Object.entries(CANADA_PROVINCE_NAMES).map(([code, name]) => [name.toLowerCase(), code])
);

export function provinceCodeFromPruid(pruid: string): string | null {
  const code = CANADA_PROVINCE_BY_PRUID[pruid.trim()];
  return code ?? null;
}

export function provinceNameFromCode(code: string): string {
  return CANADA_PROVINCE_NAMES[code.trim().toLowerCase()] ?? code.toUpperCase();
}

export function provinceCodeFromName(name: string): string | null {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  if (/^[a-z]{2}$/.test(normalized)) return normalized;
  return NAME_TO_CODE.get(normalized) ?? null;
}

export function provinceCodeFromShortCode(shortCode: string): string | null {
  const trimmed = shortCode.trim().toLowerCase();
  const withoutCountry = trimmed.replace(/^ca-/, '');
  return /^[a-z]{2}$/.test(withoutCountry) ? withoutCountry : null;
}

const PRUID_BY_PROVINCE_CODE = Object.fromEntries(
  Object.entries(CANADA_PROVINCE_BY_PRUID).map(([pruid, code]) => [code, pruid])
) as Record<string, string>;

export function provincePruidFromCode(code: string): string | null {
  return PRUID_BY_PROVINCE_CODE[code.trim().toLowerCase()] ?? null;
}
