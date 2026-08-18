import {
  fetchCountiesBulkGeoJson,
  prefetchBoundaryOutlines,
} from '@doppler-group/fieldwise-shapes/client';
import {
  fetchCountyShapeFeature,
  fetchCountyShapesForFips,
} from '@doppler-group/fieldwise-shapes/client';
import { boundsFromFeatures } from '@doppler-group/fieldwise-shapes/client';
import {
  appendLog,
  fitBounds,
  getCdnOptions,
  setGeoJsonOutline,
  wireMapDemo,
} from './shared.js';

import { mountDemoNavFromDocument } from '../shared/nav.js';

mountDemoNavFromDocument();
const logEl = document.getElementById('log');
const opts = getCdnOptions();
const mapReady = wireMapDemo(document.getElementById('map'));
void mapReady.then(() => document.getElementById('one').click());

async function showCollection(collection, label) {
  const map = await mapReady;
  if (!collection?.features?.length) {
    appendLog(logEl, `${label}: no features`);
    return;
  }
  setGeoJsonOutline(map, 'county-demo', collection);
  const bounds = boundsFromFeatures(collection.features);
  fitBounds(map, bounds);
  appendLog(logEl, label, {
    features: collection.features.length,
    bounds,
  });
}

document.getElementById('one').addEventListener('click', async () => {
  const fips = document.getElementById('fips').value.split(',')[0].trim();
  appendLog(logEl, `fetchCountyShapeFeature(${fips})`);
  const feature = await fetchCountyShapeFeature(fips, opts);
  if (!feature) {
    appendLog(logEl, 'null');
    return;
  }
  await showCollection({ type: 'FeatureCollection', features: [feature] }, 'one county');
});

document.getElementById('counties-bulk').addEventListener('click', async () => {
  appendLog(logEl, 'fetchCountiesBulkGeoJson()');
  prefetchBoundaryOutlines(opts);
  await showCollection(await fetchCountiesBulkGeoJson(opts), 'counties bulk');
});

document.getElementById('fips-bulk').addEventListener('click', async () => {
  const fips = document
    .getElementById('fips')
    .value.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  appendLog(logEl, `fetchCountyShapesForFips(${fips.join(', ')})`);
  const features = await fetchCountyShapesForFips(fips, opts);
  await showCollection({ type: 'FeatureCollection', features }, 'FIPS list');
});
