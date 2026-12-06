/** ONS Countries (December 2023) — constituent UK nations. */

export const UK_NATION_CODES = ['eng', 'sct', 'wls', 'nir'] as const;
export type UkNationCode = (typeof UK_NATION_CODES)[number];

const CTRY23CD_TO_CODE: Record<string, UkNationCode> = {
  E92000001: 'eng',
  S92000003: 'sct',
  W92000004: 'wls',
  N92000002: 'nir',
};

const CODE_TO_NAME: Record<UkNationCode, string> = {
  eng: 'England',
  sct: 'Scotland',
  wls: 'Wales',
  nir: 'Northern Ireland',
};

export function nationCodeFromCtry23cd(value: string | undefined | null): UkNationCode | null {
  const key = String(value ?? '').trim().toUpperCase();
  return CTRY23CD_TO_CODE[key] ?? null;
}

export function nationNameFromCode(code: string): string {
  const normalized = code.trim().toLowerCase() as UkNationCode;
  return CODE_TO_NAME[normalized] ?? code.toUpperCase();
}
