// Shared-point selection demos: click ring, events, setSelectedPoint, ws-point focus.
import { setupMapsDemo } from '../shared/bootstrap-maps.js';
import { createSharedPointLayers } from '../../src/ui/utils/layer-styles.ts';

await setupMapsDemo({ elements: ['point'] });

const SOURCE_ID = 'demo-points';
const mapElement = document.getElementById('selection-map');
const stateEl = document.getElementById('selection-state');
const declarativePoint = document.getElementById('declarative-point');

/** @param {string} message */
function logEvent(message) {
  console.log(`[ws-selection] ${message}`);
}

function formatSelection() {
  const selected = mapElement.getSelectedPoint?.(SOURCE_ID);
  if (!selected) {
    stateEl.textContent = 'No selection (shared layer)';
    return;
  }
  const { featureId, lngLat } = selected;
  stateEl.textContent = `${featureId} @ ${lngLat.lng.toFixed(4)}, ${lngLat.lat.toFixed(4)}`;
}

const testVenues = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { slug: 'point-1', name: 'Los Angeles', type: 'default' },
      geometry: { type: 'Point', coordinates: [-118.2437, 34.0522] },
    },
    {
      type: 'Feature',
      properties: { slug: 'point-2', name: 'Phoenix', type: 'premium' },
      geometry: { type: 'Point', coordinates: [-112.074, 33.4484] },
    },
    {
      type: 'Feature',
      properties: { slug: 'point-3', name: 'Denver', type: 'partner' },
      geometry: { type: 'Point', coordinates: [-104.9903, 39.7392] },
    },
    {
      type: 'Feature',
      properties: { slug: 'point-4', name: 'Chicago', type: 'default' },
      geometry: { type: 'Point', coordinates: [-87.6298, 41.8781] },
    },
    {
      type: 'Feature',
      properties: { slug: 'point-5', name: 'New York', type: 'default' },
      geometry: { type: 'Point', coordinates: [-74.006, 40.7128] },
    },
  ],
};

mapElement.addEventListener('ws-map-ready', () => {
  const map = mapElement.getMap();
  if (!map) {
    logEvent('ws-map-ready but no map instance');
    return;
  }

  map.addSource(SOURCE_ID, {
    type: 'geojson',
    data: testVenues,
    promoteId: 'slug',
  });

  createSharedPointLayers({
    map,
    sourceId: SOURCE_ID,
    glowLayerId: 'demo-point-glow',
    pointLayerId: 'demo-point-points',
    circleColor: [
      'match',
      ['get', 'type'],
      'premium',
      '#02cb56',
      'partner',
      '#1a73e8',
      '#ff6b35',
    ],
    glowOpacity: 0.45,
    selectionRingColor: '#ffffff',
  });

  logEvent('Shared point layers ready — click a dot');
  formatSelection();
});

mapElement.addEventListener('ws-shared-point-selected', (e) => {
  const { sourceId, featureId, previousFeatureId, lngLat } = e.detail;
  logEvent(
    `ws-shared-point-selected ${previousFeatureId ?? '∅'} → ${featureId ?? '∅'} (${sourceId})`
  );
  if (lngLat) {
    logEvent(`  ring @ ${lngLat.lng.toFixed(4)}, ${lngLat.lat.toFixed(4)}`);
  }
  formatSelection();
});

mapElement.addEventListener('ws-point-click', (e) => {
  const { featureId, sourceId, features } = e.detail;
  const name = features?.[0]?.properties?.name ?? featureId ?? '?';
  logEvent(`ws-point-click "${name}" featureId=${featureId ?? '∅'} (${sourceId})`);
});

mapElement.addEventListener('ws-point-focus', (e) => {
  const { pointId, title } = e.detail;
  logEvent(`ws-point-focus ${pointId} (${title ?? 'no title'})`);
});

mapElement.addEventListener('ws-point-blur', () => {
  logEvent('ws-point-blur');
});

document.querySelectorAll('[data-select]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const featureId = btn.getAttribute('data-select');
    if (!featureId) return;
    const ok = mapElement.setSelectedPoint(SOURCE_ID, featureId);
    logEvent(`setSelectedPoint("${featureId}") → ${ok ? 'ok' : 'failed'}`);
    formatSelection();
  });
});

document.getElementById('btn-clear')?.addEventListener('click', () => {
  mapElement.clearSelectedPoint(SOURCE_ID);
  logEvent('clearSelectedPoint()');
  formatSelection();
});

document.getElementById('btn-read')?.addEventListener('click', () => {
  const selected = mapElement.getSelectedPoint(SOURCE_ID);
  logEvent(`getSelectedPoint → ${JSON.stringify(selected)}`);
  formatSelection();
});

document.getElementById('btn-focus-point')?.addEventListener('click', () => {
  declarativePoint?.focus?.();
});

document.getElementById('btn-blur-point')?.addEventListener('click', () => {
  declarativePoint?.blur?.();
});

logEvent('Waiting for ws-map-ready…');
