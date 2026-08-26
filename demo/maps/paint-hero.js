import { setupMapsDemo } from '../shared/bootstrap-maps.js';
import { appendLog } from '../shared/demo-log.js';

const logEl = document.getElementById('log');
const mapElement = document.getElementById('paint-hero-map');

function log(message, detail) {
  appendLog(logEl, message, detail);
}

function dmaLayer() {
  return mapElement.querySelector('gk-layer[dataset="dma"]');
}

function dmaRequestInit() {
  return { headers: { Accept: 'application/json' } };
}

function wireDmaLayer() {
  const layer = dmaLayer();
  if (!layer) return;
  layer.getRequestInit = dmaRequestInit;
}

async function reloadDmaLayer() {
  const layer = dmaLayer();
  if (!layer) {
    log('dma layer not found');
    return;
  }
  wireDmaLayer();
  if (typeof layer.reloadDataset !== 'function') {
    log('reloadDataset unavailable');
    return;
  }
  await layer.reloadDataset();
}

await setupMapsDemo({ elements: ['layer'] });

wireDmaLayer();

document.getElementById('reload').addEventListener('click', () => {
  void reloadDmaLayer();
});

mapElement.addEventListener('gk-layer-ready', (event) => {
  log('gk-layer-ready', event.detail);
});

mapElement.addEventListener('gk-layer-shard', (event) => {
  log('gk-layer-shard', event.detail);
});

mapElement.addEventListener('gk-layer-click', (event) => {
  const slug = event.detail?.feature?.properties?.slug;
  log('gk-layer-click', { slug, layerId: event.detail?.layerId });
});

mapElement.addEventListener('gk-map-ready', () => {
  log('map-ready', {
    lat: mapElement.getAttribute('lat'),
    lng: mapElement.getAttribute('lng'),
    zoom: mapElement.getAttribute('zoom'),
    style: mapElement.getAttribute('map-style'),
  });
});
