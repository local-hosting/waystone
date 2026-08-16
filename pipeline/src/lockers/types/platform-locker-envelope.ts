/** Self-describing platform locker payload (all attribute layers). */

export type PlatformPayloadFormat = 'protobuf' | 'geojson' | 'json';
export type PlatformPayloadCompression = 'none' | 'gzip';

export type PlatformLockerEnvelopeV1 = {
  format: PlatformPayloadFormat;
  compression: PlatformPayloadCompression;
  schemaVersion: number;
  encoding: 'base64';
  data: string;
  regionId: string;
  recordCount: number;
};

export const PLATFORM_PAYLOAD_SCHEMA_V1 = 1;
