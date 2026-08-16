/**
 * Encode / decode platform locker envelopes (gzip + json | geojson | protobuf bytes).
 */

import { gzipSync, gunzipSync } from 'fflate';
import {
  PLATFORM_PAYLOAD_SCHEMA_V1,
  type PlatformLockerEnvelopeV1,
  type PlatformPayloadCompression,
  type PlatformPayloadFormat,
} from './types/platform-locker-envelope.js';

export function encodePlatformPayloadEnvelope(input: {
  format: PlatformPayloadFormat;
  regionId: string;
  payload: unknown;
  compression?: PlatformPayloadCompression;
  schemaVersion?: number;
}): PlatformLockerEnvelopeV1 {
  const compression = input.compression ?? 'gzip';
  const schemaVersion = input.schemaVersion ?? PLATFORM_PAYLOAD_SCHEMA_V1;
  const json = JSON.stringify(input.payload);
  const raw = Buffer.from(json, 'utf8');
  const data =
    compression === 'gzip'
      ? Buffer.from(gzipSync(raw)).toString('base64')
      : raw.toString('base64');
  const recordCount = recordCountForPayload(input.payload);
  return {
    format: input.format,
    compression,
    schemaVersion,
    encoding: 'base64',
    data,
    regionId: input.regionId.trim().toLowerCase(),
    recordCount,
  };
}

function recordCountForPayload(payload: unknown): number {
  if (!payload || typeof payload !== 'object') return 0;
  const p = payload as Record<string, unknown>;
  if (p.counties && typeof p.counties === 'object') {
    return Object.keys(p.counties as object).length;
  }
  if (p.zips && typeof p.zips === 'object') {
    return Object.keys(p.zips as object).length;
  }
  if (Array.isArray(p.features)) return p.features.length;
  return 0;
}

export function decodePlatformPayloadEnvelope<T = unknown>(
  envelope: PlatformLockerEnvelopeV1
): T {
  let bytes = Buffer.from(envelope.data, 'base64');
  if (envelope.compression === 'gzip') {
    bytes = Buffer.from(gunzipSync(bytes));
  }
  const text = bytes.toString('utf8');
  return JSON.parse(text) as T;
}

export function isPlatformLockerEnvelope(value: unknown): value is PlatformLockerEnvelopeV1 {
  if (!value || typeof value !== 'object') return false;
  const v = value as PlatformLockerEnvelopeV1;
  return (
    (v.format === 'protobuf' || v.format === 'json' || v.format === 'geojson') &&
    (v.compression === 'gzip' || v.compression === 'none') &&
    v.encoding === 'base64' &&
    typeof v.data === 'string' &&
    typeof v.regionId === 'string' &&
    typeof v.schemaVersion === 'number'
  );
}
