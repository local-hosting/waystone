/**
 * Encode / decode census state blobs (protobuf + gzip).
 */

import { gzipSync, gunzipSync } from 'fflate';
import protobuf from 'protobufjs/light';
import {
  censusColumnsToRow,
  censusRowToColumns,
  type CensusZipAttrs,
} from './demographics-fields.js';
import { DEMOGRAPHICS_SCHEMA_VERSION } from './types/demographics-envelope.js';
import {
  PLATFORM_PAYLOAD_SCHEMA_V1,
  type PlatformLockerEnvelopeV1,
} from './types/platform-locker-envelope.js';
import { isPlatformLockerEnvelope } from './platform-payload-codec.js';

/** Precompiled from corio.demographics.v1 — avoids protobufjs/full fs shims in browser. */
const STATE_DEMOGRAPHICS_ROOT_JSON = {
  nested: {
    corio: {
      nested: {
        demographics: {
          nested: {
            v1: {
              nested: {
                StateDemographics: {
                  fields: {
                    state: { type: 'string', id: 1 },
                    schemaVersion: { type: 'uint32', id: 2 },
                    rows: { rule: 'repeated', type: 'ZipRow', id: 3 },
                  },
                },
                ZipRow: {
                  fields: {
                    zip: { type: 'string', id: 1 },
                    numbers: { rule: 'repeated', type: 'float', id: 2 },
                    strings: { rule: 'repeated', type: 'string', id: 3 },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

const StateDemographics = protobuf.Root.fromJSON(
  STATE_DEMOGRAPHICS_ROOT_JSON
).lookupType('StateDemographics');

export function encodeStateDemographicsEnvelope(
  state: string,
  zips: Record<string, CensusZipAttrs>
): PlatformLockerEnvelopeV1 {
  const rows = Object.entries(zips)
    .map(([zip, attrs]) => {
      const { numbers, strings } = censusRowToColumns(attrs);
      return { zip, numbers, strings };
    })
    .sort((a, b) => a.zip.localeCompare(b.zip));

  const message = StateDemographics.create({
    state: state.toLowerCase(),
    schemaVersion: DEMOGRAPHICS_SCHEMA_VERSION,
    rows,
  });
  const err = StateDemographics.verify(message);
  if (err) throw new Error(`demographics encode verify: ${err}`);
  const raw = Buffer.from(StateDemographics.encode(message).finish());
  const compressed = gzipSync(raw);
  return {
    format: 'protobuf',
    compression: 'gzip',
    schemaVersion: PLATFORM_PAYLOAD_SCHEMA_V1,
    encoding: 'base64',
    data: Buffer.from(compressed).toString('base64'),
    regionId: state.toLowerCase(),
    recordCount: rows.length,
  };
}

export function decodeStateDemographicsEnvelope(
  envelope: PlatformLockerEnvelopeV1
): Record<string, CensusZipAttrs> {
  if (envelope.format !== 'protobuf') {
    throw new Error(`unsupported demographics format: ${envelope.format}`);
  }
  let bytes = Buffer.from(envelope.data, 'base64');
  if (envelope.compression === 'gzip') {
    bytes = Buffer.from(gunzipSync(bytes));
  }
  const decoded = StateDemographics.decode(bytes) as {
    rows?: Array<{ zip?: string; numbers?: number[]; strings?: string[] }>;
  };
  const out: Record<string, CensusZipAttrs> = {};
  for (const row of decoded.rows ?? []) {
    if (!row.zip) continue;
    out[row.zip] = censusColumnsToRow(row.zip, row.numbers ?? [], row.strings ?? []);
  }
  return out;
}

export function isDemographicsLockerEnvelope(value: unknown): value is PlatformLockerEnvelopeV1 {
  return isPlatformLockerEnvelope(value) && value.format === 'protobuf';
}
