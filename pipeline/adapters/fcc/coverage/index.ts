/** FCC coverage ingest — stub until broadband pipeline is restored under adapters/fcc. */

export async function ingestMobilePenetration(): Promise<void> {
  throw new Error('FCC mobile penetration ingest is not implemented in this adapter checkout');
}

export async function ingestSatellitePenetration(): Promise<void> {
  throw new Error('FCC satellite penetration ingest is not implemented in this adapter checkout');
}

export async function ingestFccPenetration(): Promise<void> {
  throw new Error('FCC penetration ingest is not implemented in this adapter checkout');
}

export async function ingestCoverageData(_options: {
  download?: boolean;
  penetration?: boolean;
}): Promise<void> {
  throw new Error('FCC coverage ingest is not implemented in this adapter checkout');
}
