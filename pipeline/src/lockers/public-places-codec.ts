/**
 * Encode / decode public place geopoints (protobuf + gzip envelope).
 */

import { gzipSync, gunzipSync } from 'fflate';
import protobuf from 'protobufjs/light';
import type {
  PublicPlacePoint,
  PublicPlacesGeotypePayload,
} from './types/public-place-geopoint.js';
import { PUBLIC_PLACES_SCHEMA_VERSION } from './types/public-place-geopoint.js';
import {
  PLATFORM_PAYLOAD_SCHEMA_V1,
  type PlatformLockerEnvelopeV1,
} from './types/platform-locker-envelope.js';
import { isPlatformLockerEnvelope } from './platform-payload-codec.js';

const PLACES_ROOT_JSON = {
  nested: {
    corio: {
      nested: {
        places: {
          nested: {
            v1: {
              nested: {
                PublicPlacesGeotype: {
                  fields: {
                    version: { type: 'uint32', id: 1 },
                    geotype: { type: 'string', id: 2 },
                    points: { rule: 'repeated', type: 'PublicPlacePoint', id: 3 },
                  },
                },
                PublicPlacePoint: {
                  fields: {
                    slug: { type: 'string', id: 1 },
                    lng: { type: 'double', id: 2 },
                    lat: { type: 'double', id: 3 },
                    googlePlaceId: { type: 'string', id: 4 },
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

const PublicPlacesGeotype = protobuf.Root.fromJSON(PLACES_ROOT_JSON).lookupType(
  'PublicPlacesGeotype'
);

export function toPublicPlacePoint(feature: {
  properties?: Record<string, unknown>;
  geometry?: { coordinates?: unknown };
}): PublicPlacePoint | null {
  const slug = String(feature.properties?.slug ?? '').trim();
  const coords = feature.geometry?.coordinates;
  if (!slug || !Array.isArray(coords) || coords.length < 2) return null;
  const lng = coords[0];
  const lat = coords[1];
  if (typeof lng !== 'number' || typeof lat !== 'number') return null;
  const googlePlaceId = String(feature.properties?.['id:google-place'] ?? '').trim();
  const point: PublicPlacePoint = { slug, lng, lat };
  if (googlePlaceId) point.googlePlaceId = googlePlaceId;
  return point;
}

function normalizePoint(point: PublicPlacePoint): PublicPlacePoint {
  const out: PublicPlacePoint = { slug: point.slug, lng: point.lng, lat: point.lat };
  const gp = point.googlePlaceId?.trim();
  if (gp) out.googlePlaceId = gp;
  return out;
}

export function encodePublicPlacesEnvelope(
  geotype: string,
  points: PublicPlacePoint[]
): PlatformLockerEnvelopeV1 {
  const message = PublicPlacesGeotype.create({
    version: PUBLIC_PLACES_SCHEMA_VERSION,
    geotype,
    points,
  });
  const err = PublicPlacesGeotype.verify(message);
  if (err) throw new Error(`public places encode verify: ${err}`);
  const raw = Buffer.from(PublicPlacesGeotype.encode(message).finish());
  const compressed = gzipSync(raw);
  return {
    format: 'protobuf',
    compression: 'gzip',
    schemaVersion: PLATFORM_PAYLOAD_SCHEMA_V1,
    encoding: 'base64',
    data: Buffer.from(compressed).toString('base64'),
    regionId: geotype,
    recordCount: points.length,
  };
}

export function decodePublicPlacesEnvelope(
  envelope: PlatformLockerEnvelopeV1
): PublicPlacesGeotypePayload {
  if (envelope.format !== 'protobuf') {
    throw new Error(`unsupported public places format: ${envelope.format}`);
  }
  let bytes = Buffer.from(envelope.data, 'base64');
  if (envelope.compression === 'gzip') {
    bytes = Buffer.from(gunzipSync(bytes));
  }
  const decoded = PublicPlacesGeotype.decode(bytes) as unknown as PublicPlacesGeotypePayload;
  if (!decoded || decoded.version !== PUBLIC_PLACES_SCHEMA_VERSION) {
    throw new Error('invalid public places payload version');
  }
  return {
    ...decoded,
    points: (decoded.points ?? []).map(normalizePoint),
  };
}

export function isPublicPlacesLockerEnvelope(
  value: unknown
): value is PlatformLockerEnvelopeV1 {
  return (
    isPlatformLockerEnvelope(value) &&
    value.format === 'protobuf' &&
    value.regionId.length > 0
  );
}
