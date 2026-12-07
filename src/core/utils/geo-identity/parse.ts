import type { GeoRef, GeoRefInput } from '../../types/geo-identity';
import {
  WSCounty,
  WSDMA,
  WSGeohash,
  WSH3,
  WSPlace,
  WSPoint,
  WSTract,
  WSZip,
} from './refs';
import { placeKeyFromStateAndSlug } from './normalize';

function isGeoRef(input: GeoRefInput): input is GeoRef {
  return 'kind' in input && 'value' in input;
}

function isLatLonInput(input: GeoRefInput): input is { lat: number; lon: number } {
  return 'lat' in input && 'lon' in input;
}

function isH3Input(input: GeoRefInput): input is { h3Cell: string } {
  return 'h3Cell' in input;
}

function isGeohashInput(input: GeoRefInput): input is { geohash: string } {
  return 'geohash' in input;
}

function isZipInput(input: GeoRefInput): input is { zip: string } {
  return 'zip' in input;
}

function isDmaSlugInput(input: GeoRefInput): input is { dmaSlug: string } {
  return 'dmaSlug' in input;
}

function isCountyInput(input: GeoRefInput): input is { countyFips: string } {
  return 'countyFips' in input;
}

function isTractGeoidInput(input: GeoRefInput): input is { tractGeoid: string } {
  return 'tractGeoid' in input;
}

function isPlaceKeyInput(input: GeoRefInput): input is { placeKey: string } {
  return 'placeKey' in input;
}

function isStatePlaceInput(input: GeoRefInput): input is { state: string; placeSlug: string } {
  return 'state' in input && 'placeSlug' in input;
}

/** Parse loose geo identity input into a tagged {@link GeoRef}. */
export function parseGeoRef(input: GeoRefInput): GeoRef {
  if (isGeoRef(input)) return input;

  if (isLatLonInput(input)) {
    return WSPoint(input.lat, input.lon);
  }
  if (isH3Input(input)) {
    return WSH3(String(input.h3Cell));
  }
  if (isGeohashInput(input)) {
    return WSGeohash(String(input.geohash));
  }
  if (isZipInput(input)) {
    return WSZip(input.zip);
  }
  if (isDmaSlugInput(input)) {
    return WSDMA(input.dmaSlug);
  }
  if (isCountyInput(input)) {
    return WSCounty(input.countyFips);
  }
  if (isTractGeoidInput(input)) {
    return WSTract(input.tractGeoid);
  }
  if (isPlaceKeyInput(input)) {
    return WSPlace(input.placeKey);
  }
  if (isStatePlaceInput(input)) {
    const key = placeKeyFromStateAndSlug(input.state, input.placeSlug);
    if (!key) throw new Error(`Invalid place input: ${input.state}/${input.placeSlug}`);
    return WSPlace(key);
  }

  throw new Error('Unsupported GeoRefInput');
}
