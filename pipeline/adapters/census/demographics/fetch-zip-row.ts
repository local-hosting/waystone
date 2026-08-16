/**
 * Fetch one ZIP's demographics from Census ACS 5-year API.
 */

import { CENSUS_ACS5_URL } from '../variables.js';

const CENSUS_VARS = [
  'B01001_001E',
  'B19013_001E',
  'B25064_001E',
  'B01002_001E',
  'B25003_001E',
  'B25003_002E',
  'B25003_003E',
  'B02001_001E',
  'B02001_002E',
  'B02001_003E',
  'B02001_005E',
  'B03003_001E',
  'B03003_003E',
  'C16001_001E',
  'C16001_003E',
  'C16001_021E',
  'B25010_001E',
  'B15003_001E',
  'B15003_022E',
  'B15003_023E',
  'B15003_024E',
  'B15003_025E',
  'B11005_001E',
  'B11005_002E',
  'B08301_001E',
  'B08301_003E',
  'B08301_004E',
  'B08301_010E',
  'B08301_021E',
  'B28011_001E',
  'B28011_002E',
  'B28011_004E',
  'B28011_008E',
  'B28001_001E',
  'B28001_005E',
  'B28001_006E',
  'B28001_011E',
  'B08201_001E',
  'B08201_002E',
  'B08201_003E',
  'B08201_004E',
  'B08201_005E',
  'B08201_006E',
] as const;

export type ZipDemographicRow = Record<string, number | string>;

function pct(part?: number, total?: number): number | undefined {
  if (!Number.isFinite(part) || !Number.isFinite(total) || !total) return undefined;
  return Math.round((Number(part) / Number(total)) * 100);
}

function num(row: Record<string, string>, key: string): number | undefined {
  const raw = row[key];
  if (raw === undefined) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export async function fetchZipDemographics(
  zip: string,
  zipToH3: Map<string, string>
): Promise<ZipDemographicRow | null> {
  const url = `${CENSUS_ACS5_URL}?get=${CENSUS_VARS.join(',')}&for=zip%20code%20tabulation%20area:${zip}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const payload = (await res.json()) as string[][];
  if (!Array.isArray(payload) || payload.length < 2) return null;
  const headers = payload[0];
  const values = payload[1];
  const row: Record<string, string> = {};
  for (let i = 0; i < headers.length; i++) row[headers[i]] = values[i];

  const totalPop = num(row, 'B01001_001E');
  const raceTotal = num(row, 'B02001_001E');
  const hispanicTotal = num(row, 'B03003_001E');
  const langTotal = num(row, 'C16001_001E');
  const eduTotal = num(row, 'B15003_001E');
  const hhTotal = num(row, 'B11005_001E');
  const workers = num(row, 'B08301_001E');
  const internetTotal = num(row, 'B28011_001E');
  const phoneTotal = num(row, 'B28001_001E');
  const vehiclesTotal = num(row, 'B08201_001E');

  const genZ =
    2 *
    ((num(row, 'B01001_007E') ?? 0) +
      (num(row, 'B01001_008E') ?? 0) +
      (num(row, 'B01001_009E') ?? 0) +
      (num(row, 'B01001_010E') ?? 0));
  const millennials =
    2 *
    ((num(row, 'B01001_011E') ?? 0) +
      (num(row, 'B01001_012E') ?? 0) +
      (num(row, 'B01001_013E') ?? 0) +
      (num(row, 'B01001_014E') ?? 0));
  const genX =
    2 *
    ((num(row, 'B01001_015E') ?? 0) +
      (num(row, 'B01001_016E') ?? 0) +
      (num(row, 'B01001_017E') ?? 0) +
      (num(row, 'B01001_018E') ?? 0) +
      (num(row, 'B01001_019E') ?? 0));
  const boomers =
    2 *
    ((num(row, 'B01001_020E') ?? 0) +
      (num(row, 'B01001_021E') ?? 0) +
      (num(row, 'B01001_022E') ?? 0));

  const generations = [
    { name: 'Gen Z', count: genZ },
    { name: 'Millennials', count: millennials },
    { name: 'Gen X', count: genX },
    { name: 'Boomers', count: boomers },
  ]
    .filter((g) => g.count > 0)
    .sort((a, b) => b.count - a.count);

  const languages = [
    { name: 'Spanish', count: num(row, 'C16001_003E') ?? 0 },
    { name: 'Chinese', count: num(row, 'C16001_021E') ?? 0 },
  ]
    .filter((l) => l.count > 0)
    .sort((a, b) => b.count - a.count);

  const ethnicityShares = [
    { name: 'white', pct: pct(num(row, 'B02001_002E'), raceTotal) ?? 0 },
    { name: 'black', pct: pct(num(row, 'B02001_003E'), raceTotal) ?? 0 },
    { name: 'hispanic', pct: pct(num(row, 'B03003_003E'), hispanicTotal) ?? 0 },
    { name: 'asian', pct: pct(num(row, 'B02001_005E'), raceTotal) ?? 0 },
    { name: 'other', pct: 0 },
  ].sort((a, b) => b.pct - a.pct);

  const collegeNumerator =
    (num(row, 'B15003_022E') ?? 0) +
    (num(row, 'B15003_023E') ?? 0) +
    (num(row, 'B15003_024E') ?? 0) +
    (num(row, 'B15003_025E') ?? 0);

  return {
    totalPopulation: totalPop ?? 0,
    medianHouseholdIncome: num(row, 'B19013_001E') ?? 0,
    medianRent: num(row, 'B25064_001E') ?? 0,
    medianAge: num(row, 'B01002_001E') ?? 0,
    avgHouseholdSize: num(row, 'B25010_001E') ?? 0,
    renterOccupiedPct: pct(num(row, 'B25003_003E'), num(row, 'B25003_001E')) ?? 0,
    whitePct: pct(num(row, 'B02001_002E'), raceTotal) ?? 0,
    blackPct: pct(num(row, 'B02001_003E'), raceTotal) ?? 0,
    hispanicPct: pct(num(row, 'B03003_003E'), hispanicTotal) ?? 0,
    asianPct: pct(num(row, 'B02001_005E'), raceTotal) ?? 0,
    topEthnicity: ethnicityShares[0]?.name ?? 'other',
    topEthnicityPct: Math.round(ethnicityShares[0]?.pct ?? 0),
    secondEthnicity: ethnicityShares[1]?.name ?? 'other',
    secondEthnicityPct: Math.round(ethnicityShares[1]?.pct ?? 0),
    topGeneration: generations[0]?.name ?? '',
    topGenerationPct: pct(generations[0]?.count, totalPop) ?? 0,
    secondGeneration: generations[1]?.name ?? '',
    secondGenerationPct: pct(generations[1]?.count, totalPop) ?? 0,
    topLanguage: languages[0]?.name ?? '',
    topLanguagePct: pct(languages[0]?.count, langTotal) ?? 0,
    collegePct: pct(collegeNumerator, eduTotal) ?? 0,
    householdsWithChildrenPct: pct(num(row, 'B11005_002E'), hhTotal) ?? 0,
    droveAlonePct: pct(num(row, 'B08301_003E'), workers) ?? 0,
    carpoolPct: pct(num(row, 'B08301_004E'), workers) ?? 0,
    publicTransitPct: pct(num(row, 'B08301_010E'), workers) ?? 0,
    workFromHomePct: pct(num(row, 'B08301_021E'), workers) ?? 0,
    workedFromHomePct: pct(num(row, 'B08301_021E'), workers) ?? 0,
    broadbandPct: pct(num(row, 'B28011_002E'), internetTotal) ?? 0,
    broadbandTypePct: pct(num(row, 'B28011_002E'), internetTotal) ?? 0,
    cellularOnlyPct: pct(num(row, 'B28011_004E'), internetTotal) ?? 0,
    noInternetPct: pct(num(row, 'B28011_008E'), internetTotal) ?? 0,
    landlinePct: pct(num(row, 'B28001_005E'), phoneTotal) ?? 0,
    cellphoneOnlyPct: pct(num(row, 'B28001_006E'), phoneTotal) ?? 0,
    noPhonePct: pct(num(row, 'B28001_011E'), phoneTotal) ?? 0,
    noVehiclePct: pct(num(row, 'B08201_002E'), vehiclesTotal) ?? 0,
    oneVehiclePct: pct(num(row, 'B08201_003E'), vehiclesTotal) ?? 0,
    twoOrMoreVehiclesPct:
      pct(
        (num(row, 'B08201_004E') ?? 0) +
          (num(row, 'B08201_005E') ?? 0) +
          (num(row, 'B08201_006E') ?? 0),
        vehiclesTotal
      ) ?? 0,
    h3: zipToH3.get(zip) ?? '',
  };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function run(): Promise<void> {
    while (next < items.length) {
      const idx = next++;
      out[idx] = await worker(items[idx]);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () => run());
  await Promise.all(workers);
  return out;
}

export async function fetchZipDemographicsBatch(
  zips: string[],
  zipToH3: Map<string, string>,
  concurrency = 8
): Promise<{ rows: Record<string, ZipDemographicRow>; fetched: number }> {
  const rows: Record<string, ZipDemographicRow> = {};
  let fetched = 0;
  const results = await mapWithConcurrency(zips, concurrency, async (zip) => {
    try {
      return await fetchZipDemographics(zip, zipToH3);
    } catch {
      return null;
    }
  });
  for (let i = 0; i < zips.length; i++) {
    const row = results[i];
    if (!row) continue;
    rows[zips[i]] = row;
    fetched++;
  }
  return { rows, fetched };
}
