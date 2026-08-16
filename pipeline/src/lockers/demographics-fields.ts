/** Stable column order for protobuf + JSON census rows (excluding zip / h3). */

export const CENSUS_STRING_FIELDS = [
  'secondEthnicity', 'secondGeneration', 'topEthnicity', 'topGeneration', 'topLanguage',
] as const;

export const CENSUS_NUMERIC_FIELDS = [
  'asianPct', 'avgHouseholdSize', 'blackPct', 'broadbandPct', 'broadbandTypePct',
  'carpoolPct', 'cellphoneOnlyPct', 'cellularOnlyPct', 'collegePct', 'constructionPct',
  'droveAlonePct', 'hispanicPct', 'householdsWithChildrenPct', 'landlinePct', 'medianAge',
  'medianHouseholdIncome', 'medianRent', 'multiUnitPct', 'noInternetPct', 'noPhonePct',
  'noVehiclePct', 'oneVehiclePct', 'productionPct', 'professionalPct', 'publicTransitPct',
  'renterOccupiedPct', 'salesOfficePct', 'secondEthnicityPct', 'secondGenerationPct',
  'selfEmployedPct', 'servicePct', 'singleFamilyPct', 'singlePersonPct', 'topEthnicityPct',
  'topGenerationPct', 'topLanguagePct', 'totalPopulation', 'twoOrMoreVehiclesPct', 'whitePct',
  'workFromHomePct', 'workedFromHomePct',
] as const;

export type CensusZipAttrs = Record<string, unknown>;

export function censusRowToColumns(row: CensusZipAttrs): { numbers: number[]; strings: string[] } {
  const numbers = CENSUS_NUMERIC_FIELDS.map(key => {
    const value = row[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
  });
  const strings = CENSUS_STRING_FIELDS.map(key => (typeof row[key] === 'string' ? String(row[key]) : ''));
  return { numbers, strings };
}

export function censusColumnsToRow(zip: string, numbers: readonly number[], strings: readonly string[]): CensusZipAttrs {
  const row: CensusZipAttrs = { zip };
  CENSUS_NUMERIC_FIELDS.forEach((key, index) => { row[key] = numbers[index] ?? 0; });
  CENSUS_STRING_FIELDS.forEach((key, index) => { row[key] = strings[index] ?? ''; });
  return row;
}
