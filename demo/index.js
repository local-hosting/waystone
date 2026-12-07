import { setupMapsDemo } from './shared/bootstrap-maps.js';
import { createMcpChatController } from './shared/mcp-chat-controller.js';
import { createMapPerformanceLogger } from './shared/map-performance.js';
import { waystoneNotify } from '../src/core/utils/logger.ts';
import { createMapThemeController } from '../src/ui/utils/map-surface/theme.ts';
import { encodeGeohash, decodeGeohash, geohashBounds } from '../src/core/utils/geohash/index.ts';
import { coordinatesToH3, h3ToCoordinates } from '../src/h3/src/geometry/core.ts';
import { h3ToBoundary } from '../src/h3/src/geometry/boundary.ts';
import { h3CellsForMapViewport } from '../src/h3/src/viewport/map-viewport-h3.ts';
import { h3CoveragePolygonCollection } from '../src/h3/src/viewport/viewport-coverage.ts';
import { mapCameraScopeH3Cells } from '../src/h3/src/viewport/map-camera-scope-cells.ts';
import { readMapViewportSizePx } from '../src/h3/src/viewport/h3-pan-lock-resolution-containing-viewport.ts';
import { createH3GridLayerController } from '../src/ui/utils/map-surface/h3-grid-layer-controller.ts';

const demoLog = waystoneNotify('demo');

const demoConfig = await setupMapsDemo({ useFullUi: true });

const mapElement = document.getElementById('ws-map-workspace-map');
const messagesElement = document.getElementById('ws-chat-messages');
const formElement = document.getElementById('ws-chat-form');
const inputElement = document.getElementById('ws-chat-input');
const selectElement = document.getElementById('ws-demo-select');
const themeToggleElement = document.getElementById('ws-theme-toggle');
const latInputElement = document.getElementById('ws-map-lat');
const lngInputElement = document.getElementById('ws-map-lng');
const zoomInputElement = document.getElementById('ws-map-zoom');
const pitchInputElement = document.getElementById('ws-map-pitch');
const bearingInputElement = document.getElementById('ws-map-bearing');
const geohashInputElement = document.getElementById('ws-map-geohash');
const h3InputElement = document.getElementById('ws-map-h3');
const outerGeohashInputElement = document.getElementById('ws-map-geohash-outer');
const outerH3InputElement = document.getElementById('ws-map-h3-outer');
const savedScopeH3Grid = createH3GridLayerController({
  sourceId: 'ws-map-saved-h3-grid-source',
  fillLayerId: 'ws-map-saved-h3-grid-fill',
  lineLayerId: 'ws-map-saved-h3-grid-line',
  fillLayer: {
    id: 'ws-map-saved-h3-grid-fill',
    type: 'fill',
    source: 'ws-map-saved-h3-grid-source',
    paint: {
      'fill-color': '#18181b',
      'fill-opacity': 0.12,
    },
  },
  lineLayer: {
    id: 'ws-map-saved-h3-grid-line',
    type: 'line',
    source: 'ws-map-saved-h3-grid-source',
    paint: {
      'line-color': '#18181b',
      'line-opacity': 0.72,
      'line-width': 2,
    },
  },
});
const innerH3Grid = createH3GridLayerController({
  sourceId: 'ws-map-inner-h3-grid-source',
  fillLayerId: 'ws-map-inner-h3-grid-fill',
  lineLayerId: 'ws-map-inner-h3-grid-line',
  fillLayer: {
    id: 'ws-map-inner-h3-grid-fill',
    type: 'fill',
    source: 'ws-map-inner-h3-grid-source',
    paint: {
      'fill-color': '#2563eb',
      'fill-opacity': 0.12,
    },
  },
  lineLayer: {
    id: 'ws-map-inner-h3-grid-line',
    type: 'line',
    source: 'ws-map-inner-h3-grid-source',
    paint: {
      'line-color': '#2563eb',
      'line-opacity': 0.9,
      'line-width': 2,
    },
  },
});
const outerH3Grid = createH3GridLayerController({
  sourceId: 'ws-map-outer-h3-grid-source',
  fillLayerId: 'ws-map-outer-h3-grid-fill',
  lineLayerId: 'ws-map-outer-h3-grid-line',
  fillLayer: {
    id: 'ws-map-outer-h3-grid-fill',
    type: 'fill',
    source: 'ws-map-outer-h3-grid-source',
    paint: {
      'fill-color': '#ea580c',
      'fill-opacity': 0.08,
    },
  },
  lineLayer: {
    id: 'ws-map-outer-h3-grid-line',
    type: 'line',
    source: 'ws-map-outer-h3-grid-source',
    paint: {
      'line-color': '#ea580c',
      'line-opacity': 0.95,
      'line-width': 3,
    },
  },
});

function syncSavedScopeH3(liveMap) {
  if (!liveMap) return;

  const center = liveMap.getCenter?.();
  const zoom = liveMap.getZoom?.();
  if (!center || !Number.isFinite(zoom)) return;

  const innerEnabled = mapElement.getAttribute('h3-inner-enabled') !== 'false';
  const outerEnabled = mapElement.getAttribute('h3-outer-enabled') !== 'false';
  const pair = mapCameraScopeH3Cells(
    { center: [center.lng, center.lat], zoom },
    readMapViewportSizePx(liveMap),
  );

  if (!innerEnabled) {
    innerH3Grid.removeLayers(liveMap);
  } else {
    innerH3Grid.ensureLayers(liveMap);
    innerH3Grid.setData(
      liveMap,
      h3CoveragePolygonCollection([pair.inner], { maxFeatures: 1 }),
    );
  }

  if (!outerEnabled) {
    outerH3Grid.removeLayers(liveMap);
  } else {
    outerH3Grid.ensureLayers(liveMap);
    outerH3Grid.setData(
      liveMap,
      h3CoveragePolygonCollection([pair.outer], { maxFeatures: 1 }),
    );
  }

  const legacyEnabled = mapElement.getAttribute('saved-scope-enabled') !== 'false';
  if (!legacyEnabled) {
    savedScopeH3Grid.removeLayers(liveMap);
    return;
  }
  const cells = h3CellsForMapViewport(liveMap, { maxCells: 120 });
  savedScopeH3Grid.ensureLayers(liveMap);
  savedScopeH3Grid.setData(
    liveMap,
    h3CoveragePolygonCollection(cells, { maxFeatures: 120 }),
  );
}

const themeController = createMapThemeController({
  initialThemeName:
    mapElement.getAttribute('theme') === 'dark'
      ? 'dark'
      : mapElement.getAttribute('theme') === 'light'
        ? 'light'
        : undefined,
  followSystem: mapElement.getAttribute('theme') === null,
  onChange(themeName) {
    document.body.dataset.theme = themeName;
    if (typeof mapElement.setTheme === 'function') {
      mapElement.setTheme(themeName);
    } else {
      mapElement.setAttribute('theme', themeName);
    }
    if (themeToggleElement) {
      const dark = themeName === 'dark';
      themeToggleElement.textContent = dark ? '☀' : '☾';
      themeToggleElement.setAttribute(
        'aria-label',
        dark ? 'Switch to light theme' : 'Switch to dark theme',
      );
    }
  },
});

themeToggleElement?.addEventListener('click', () => {
  themeController.toggleThemeName();
});

const encodeDemoGeohash = encodeGeohash(7);
let activeLocationType = 'geohash';

function finiteOr(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function outerGeohashForH3Outer(h3Outer) {
  const boundary = h3ToBoundary(h3Outer);
  if (!boundary.length) return null;

  const [lat, lng] = h3ToCoordinates(h3Outer);
  const west = Math.min(...boundary.map(([pointLat, pointLng]) => pointLng));
  const south = Math.min(...boundary.map(([pointLat, pointLng]) => pointLat));
  const east = Math.max(...boundary.map(([pointLat, pointLng]) => pointLng));
  const north = Math.max(...boundary.map(([pointLat, pointLng]) => pointLat));
  let outer = null;
  for (let precision = 1; precision <= 12; precision += 1) {
    const hash = encodeGeohash(precision)([lat, lng]);
    const [hashWest, hashSouth, hashEast, hashNorth] = geohashBounds(hash);
    if (
      hashWest <= west &&
      hashSouth <= south &&
      hashEast >= east &&
      hashNorth >= north
    ) {
      outer = hash;
    } else {
      break;
    }
  }
  // At coarse zoom levels, an H3 hex can be wider or taller than every
  // geohash in the aligned hierarchy. Keep reporting the approximate
  // geohash for the H3 center instead of leaving the inspector blank.
  return outer ?? encodeGeohash(1)([lat, lng]);
}

function readUnifiedUrlState() {
  const params = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash;
  let type = null;
  let value = null;
  let zoom = params.get('zoom') ? Number(params.get('zoom')) : null;
  let pitch = params.get('pitch') ? Number(params.get('pitch')) : null;
  let bearing = params.get('bearing') ? Number(params.get('bearing')) : null;

  if (params.get('lat') && params.get('lng')) {
    type = 'latlng';
  } else if (params.get('geohash')) {
    type = 'geohash';
    value = params.get('geohash').trim();
  } else if (params.get('h3')) {
    type = 'h3';
    value = params.get('h3').trim();
  }

  if (rawHash.startsWith('#geohash=')) {
    const parts = rawHash.slice('#geohash='.length).split('/');
    type = 'geohash';
    value = parts[0] || null;
    zoom = parts[1] ? Number(parts[1]) : zoom;
    pitch = parts[2] ? Number(parts[2]) : pitch;
    bearing = parts[3] ? Number(parts[3]) : bearing;
  } else if (rawHash.startsWith('#h3=')) {
    const parts = rawHash.slice('#h3='.length).split('/');
    type = 'h3';
    value = parts[0] || null;
    zoom = parts[1] ? Number(parts[1]) : zoom;
    pitch = parts[2] ? Number(parts[2]) : pitch;
    bearing = parts[3] ? Number(parts[3]) : bearing;
  } else if (rawHash.startsWith('#map=')) {
    const parts = rawHash.slice(5).split('/');
    if (parts.length >= 3) {
      const hashZoom = Number(parts[0]);
      const lat = Number(parts[1]);
      const lng = Number(parts[2]);
      if ([hashZoom, lat, lng].every(Number.isFinite)) {
        type = 'latlng';
        value = null;
        zoom = hashZoom;
        pitch = parts[3] ? Number(parts[3]) : pitch;
        bearing = parts[4] ? Number(parts[4]) : bearing;
        return {
          type,
          center: [lng, lat],
          zoom,
          pitch: Number.isFinite(pitch) ? pitch : 0,
          bearing: Number.isFinite(bearing) ? bearing : 0,
        };
      }
    }
  }

  if (type === 'geohash' && value) {
    try {
      const point = decodeGeohash(value);
      return {
        type,
        geohash: value,
        center: [point[1], point[0]],
        zoom: Number.isFinite(zoom) ? zoom : null,
        pitch: Number.isFinite(pitch) ? pitch : 0,
        bearing: Number.isFinite(bearing) ? bearing : 0,
      };
    } catch {
      return null;
    }
  }

  if (type === 'h3' && value) {
    try {
      const point = h3ToCoordinates(value);
      return {
        type,
        h3: value,
        center: [point[1], point[0]],
        zoom: Number.isFinite(zoom) ? zoom : null,
        pitch: Number.isFinite(pitch) ? pitch : 0,
        bearing: Number.isFinite(bearing) ? bearing : 0,
      };
    } catch {
      return null;
    }
  }

  if (type === 'latlng') {
    const lat = Number(params.get('lat'));
    const lng = Number(params.get('lng'));
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return {
        type,
        center: [lng, lat],
        zoom: Number.isFinite(zoom) ? zoom : null,
        pitch: Number.isFinite(pitch) ? pitch : 0,
        bearing: Number.isFinite(bearing) ? bearing : 0,
      };
    }
  }

  return null;
}

let unifiedUrlTimer = null;
let unifiedUrlMap = null;
let lastUnifiedUrlHref = '';

function updateUnifiedUrl(liveMap) {
  if (!liveMap?.getCenter || typeof liveMap.getZoom !== 'function') return;
  unifiedUrlMap = liveMap;
  if (unifiedUrlTimer) clearTimeout(unifiedUrlTimer);
  unifiedUrlTimer = setTimeout(() => {
    unifiedUrlTimer = null;
    const map = unifiedUrlMap;
    unifiedUrlMap = null;
    if (!map) return;
    const center = map.getCenter();
    const lat = finiteOr(center.lat, 0);
    const lng = finiteOr(center.lng, 0);
    const zoom = Math.round(map.getZoom() * 100) / 100;
    const pitch = typeof map.getPitch === 'function' ? Math.round(map.getPitch() * 10) / 10 : 0;
    const bearing = typeof map.getBearing === 'function' ? Math.round(map.getBearing() * 10) / 10 : 0;
    const url = new URL(window.location.href);

    url.searchParams.delete('lat');
    url.searchParams.delete('lng');
    url.searchParams.delete('zoom');
    url.searchParams.delete('pitch');
    url.searchParams.delete('bearing');
    url.searchParams.delete('geohash');
    url.searchParams.delete('h3');
    let hash = `#map=${zoom}/${Math.round(lat * 100000) / 100000}/${Math.round(lng * 100000) / 100000}`;
    if (pitch !== 0 || bearing !== 0) {
      hash += `/${pitch}/${bearing}`;
    }
    url.hash = hash;
    if (url.href === window.location.href || url.href === lastUnifiedUrlHref) return;
    lastUnifiedUrlHref = url.href;
    try {
      history.replaceState(history.state, '', url);
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'SecurityError') throw error;
    }
  }, 250);
}

function syncMapInspector(liveMap) {
  if (!liveMap?.getCenter || typeof liveMap.getZoom !== 'function') return;
  const center = liveMap.getCenter();
  const lat = finiteOr(center.lat, 0);
  const lng = finiteOr(center.lng, 0);
  const zoom = liveMap.getZoom();
  const pitch = typeof liveMap.getPitch === 'function' ? liveMap.getPitch() : 0;
  const bearing = typeof liveMap.getBearing === 'function' ? liveMap.getBearing() : 0;
  const innerGeohash = encodeDemoGeohash([lat, lng]);
  const viewportSize = readMapViewportSizePx(liveMap);
  const scopeCells = mapCameraScopeH3Cells(
    { center: [lng, lat], zoom },
    viewportSize,
  );
  const innerH3 = scopeCells.inner;
  const outerGeohash = outerGeohashForH3Outer(scopeCells.outer);

  if (latInputElement) latInputElement.value = lat.toFixed(3);
  if (lngInputElement) lngInputElement.value = lng.toFixed(3);
  if (zoomInputElement) zoomInputElement.value = (Math.round(zoom * 100) / 100).toFixed(2);
  if (pitchInputElement) pitchInputElement.value = (Math.round(pitch * 10) / 10).toFixed(1);
  if (bearingInputElement) bearingInputElement.value = (Math.round(bearing * 10) / 10).toFixed(1);
  if (geohashInputElement) geohashInputElement.value = innerGeohash;
  if (h3InputElement) h3InputElement.value = innerH3.replace(/f+$/, '');
  if (outerGeohashInputElement) outerGeohashInputElement.value = outerGeohash ?? '';
  if (outerH3InputElement) outerH3InputElement.value = scopeCells.outer.replace(/f+$/, '');
  syncSavedScopeH3(liveMap);
}

function applyMapInspector(liveMap) {
  if (!liveMap) return;
  const lat = Number(latInputElement?.value);
  const lng = Number(lngInputElement?.value);
  const zoom = Number(zoomInputElement?.value);
  const pitch = Number(pitchInputElement?.value);
  const bearing = Number(bearingInputElement?.value);

  if ([lat, lng, zoom, pitch, bearing].every(Number.isFinite)) {
    activeLocationType = 'latlng';
    void mcp.syncCamera({
      lat,
      lng,
      zoom,
      pitch,
      bearing,
    }, true);
  }
}

function attachMapInspectorInputs(liveMap) {
  const applyLatLng = () => applyMapInspector(liveMap);
  for (const input of [
    latInputElement,
    lngInputElement,
    zoomInputElement,
    pitchInputElement,
    bearingInputElement,
  ]) {
    input?.addEventListener('change', applyLatLng);
  }

  geohashInputElement?.addEventListener('change', () => {
    try {
      const point = decodeGeohash(geohashInputElement.value.trim());
      activeLocationType = 'geohash';
      void mcp.syncCamera({
        lat: point[0],
        lng: point[1],
        zoom: Number(zoomInputElement?.value) || liveMap.getZoom?.() || 4,
        pitch: Number(pitchInputElement?.value) || 0,
        bearing: Number(bearingInputElement?.value) || 0,
      }, true);
    } catch {
      syncMapInspector(liveMap);
    }
  });

  h3InputElement?.addEventListener('change', () => {
    try {
      const raw = h3InputElement.value.trim();
      const normalized = raw.length < 15 ? raw.padEnd(15, 'f') : raw;
      const point = h3ToCoordinates(normalized);
      activeLocationType = 'h3';
      syncSavedScopeH3(liveMap);
      void mcp.syncCamera({
        lat: point[0],
        lng: point[1],
        zoom: Number(zoomInputElement?.value) || liveMap.getZoom?.() || 4,
        pitch: Number(pitchInputElement?.value) || 0,
        bearing: Number(bearingInputElement?.value) || 0,
      }, true);
    } catch {
      syncMapInspector(liveMap);
    }
  });
}

const performanceLogger = createMapPerformanceLogger({
  mapElement,
  log: demoLog,
});

const mcp = createMcpChatController({
  mapElement,
  messagesElement,
  formElement,
  inputElement,
  onThemeChange(themeName) {
    themeController.setThemeName(themeName);
  },
});

mcp.runtime.subscribe((change) => {
  const camera = change.document?.camera;
  if (!camera) return;
  const liveMap = mcp.getLiveMap();
  if (!liveMap) return;
  syncMapInspector(liveMap);
  updateUnifiedUrl(liveMap);
});

let locationInitialApplied = false;

function applyInitialLocation(liveMap) {
  if (!liveMap || locationInitialApplied) return;
  const state = readUnifiedUrlState();
  if (!state) return;
  locationInitialApplied = true;
  activeLocationType = state.type;
  void mcp.syncCamera({
    lat: state.center[1],
    lng: state.center[0],
    zoom: state.zoom ?? liveMap.getZoom?.() ?? 4,
    pitch: state.pitch,
    bearing: state.bearing,
  }, true);
  updateUnifiedUrl(liveMap);
}

mapElement.addEventListener('ws-map-ready', () => {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  applyInitialLocation(liveMap);
  syncMapInspector(liveMap);
  attachMapInspectorInputs(liveMap);
  applyPendingDemoCamera();
  liveMap?.on?.('moveend', () => {
    const center = liveMap.getCenter?.();
    if (center) {
      void mcp.syncCamera({
        lat: center.lat,
        lng: center.lng,
        zoom: liveMap.getZoom?.() ?? 4,
        pitch: liveMap.getPitch?.() ?? 0,
        bearing: liveMap.getBearing?.() ?? 0,
      }, false, 'sync');
    }
    updateUnifiedUrl(liveMap);
    syncMapInspector(liveMap);
  });
}, { once: false });

let navigationElement = mapElement.querySelector('ws-control-navigation');
let layerTogglesElement = mapElement.querySelector('ws-control-layer-toggles');
let actionsElement = mapElement.querySelector('ws-control-actions');
let savedCamera = null;

function rehydrateDemoControls() {
  navigationElement?.remove();
  layerTogglesElement?.remove();
  actionsElement?.remove();

  navigationElement = document.createElement('ws-control-navigation');
  navigationElement.setAttribute('position', 'top-right');
  navigationElement.setAttribute('show-compass', '');
  navigationElement.setAttribute('show-zoom', '');

  layerTogglesElement = document.createElement('ws-control-layer-toggles');
  layerTogglesElement.setAttribute('position', 'bottom-left');
  layerTogglesElement.addEventListener('change', handleLayerToggleChange);

  actionsElement = document.createElement('ws-control-actions');
  actionsElement.setAttribute('position', 'bottom-right');
  actionsElement.setAttribute('aria-label', 'Map view actions');
  actionsElement.setAttribute(
    'actions',
    '[{"id":"save","label":"Save map view","icon":"save"},{"id":"snap","label":"Snap back to saved view","icon":"snap"}]',
  );

  mapElement.append(navigationElement, layerTogglesElement, actionsElement);

  actionsElement.addEventListener('action', (event) => {
    const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
    if (!liveMap) return;
    if (event.detail?.id === 'save') {
      const center = liveMap.getCenter?.();
      savedCamera = {
        center: center ? [center.lng, center.lat] : null,
        zoom: typeof liveMap.getZoom === 'function' ? liveMap.getZoom() : null,
        pitch: typeof liveMap.getPitch === 'function' ? liveMap.getPitch() : 0,
        bearing: typeof liveMap.getBearing === 'function' ? liveMap.getBearing() : 0,
      };
      demoLog.log('Map view saved', savedCamera);
    }
    if (event.detail?.id === 'snap' && savedCamera?.center && savedCamera.zoom !== null) {
      liveMap.easeTo?.({
        center: savedCamera.center,
        zoom: savedCamera.zoom,
        pitch: savedCamera.pitch,
        bearing: savedCamera.bearing,
        duration: 400,
        essential: true,
      });
    }
  });

  requestAnimationFrame(surfaceDemoControls);
}

function surfaceDemoControls() {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  if (!liveMap || typeof liveMap.addControl !== 'function') return;

  if (mapElement.getAttribute('provider') === 'mapbox') return;

  if (!savedCamera) {
    const center = liveMap.getCenter?.();
    savedCamera = {
      center: center ? [center.lng, center.lat] : null,
      zoom: typeof liveMap.getZoom === 'function' ? liveMap.getZoom() : null,
      pitch: typeof liveMap.getPitch === 'function' ? liveMap.getPitch() : 0,
      bearing: typeof liveMap.getBearing === 'function' ? liveMap.getBearing() : 0,
    };
  }

  for (const element of [navigationElement, layerTogglesElement, actionsElement]) {
    const control = element?.control;
    if (!control) continue;
    const position =
      element === navigationElement
        ? 'top-right'
        : element === layerTogglesElement
          ? 'bottom-left'
          : 'bottom-right';
    const hasControl =
      typeof liveMap.hasControl === 'function'
        ? liveMap.hasControl(control)
        : false;
    if (!hasControl) {
      liveMap.addControl(control, position);
    }
  }
}

mapElement.addEventListener('ws-map-ready', () => {
  requestAnimationFrame(surfaceDemoControls);
  applyPendingDemoCamera();
});
mapElement.addEventListener('ws-map-style-load', () => {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  syncSavedScopeH3(liveMap);
  requestAnimationFrame(surfaceDemoControls);
  applyPendingDemoCamera();
});
mapElement.addEventListener('ws-map-provider-change', (event) => {
  if (!event.detail?.success) return;
  rehydrateDemoControls();
  requestAnimationFrame(() => {
    const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
    syncSavedScopeH3(liveMap);
    applyPendingDemoCamera();
  });
});

actionsElement?.addEventListener('action', (event) => {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  if (!liveMap) return;

  if (event.detail?.id === 'save') {
    const center = liveMap.getCenter?.();
    savedCamera = {
      center: center ? [center.lng, center.lat] : null,
      zoom: typeof liveMap.getZoom === 'function' ? liveMap.getZoom() : null,
      pitch: typeof liveMap.getPitch === 'function' ? liveMap.getPitch() : 0,
      bearing: typeof liveMap.getBearing === 'function' ? liveMap.getBearing() : 0,
    };
    demoLog.log('Map view saved', savedCamera);
  }

  if (event.detail?.id === 'snap') {
    if (!savedCamera?.center || savedCamera.zoom === null) {
      demoLog.warn('No saved map view');
      return;
    }
    if (typeof liveMap.easeTo === 'function') {
      liveMap.easeTo({
        center: savedCamera.center,
        zoom: savedCamera.zoom,
        pitch: savedCamera.pitch,
        bearing: savedCamera.bearing,
        duration: 400,
        essential: true,
      });
    }
  }
});

function handleLayerToggleChange(event) {
  demoLog.log('Map layer toggle changed', event.detail);
  if (event.detail?.toggle === 'savedScope'
    || event.detail?.toggle === 'innerH3'
    || event.detail?.toggle === 'outerH3') {
    const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
    syncSavedScopeH3(liveMap);
  }
}

layerTogglesElement?.addEventListener('change', handleLayerToggleChange);

mapElement.addEventListener('ws-map-provider-change', (event) => {
  const detail = event.detail ?? {};
  if (detail.success) {
    demoLog.log('Map provider changed', {
      success: detail.success,
      provider: detail.provider,
      previousProvider: detail.previousProvider,
      styleUrl: detail.styleUrl,
    });
  } else {
    demoLog.warn('Map provider change failed', {
      success: detail.success,
      provider: detail.provider,
      previousProvider: detail.previousProvider,
      error: detail.error?.message ?? String(detail.error ?? 'switch failed'),
    });
  }
});


const demoModes = {
  overview: { center: [-74.006, 40.7128], zoom: 12 },
  scrolling: { center: [-98.5795, 39.8283], zoom: 4 },
  standalone: { center: [-98.5795, 39.8283], zoom: 4 },
  'fit-bounds': { center: [-98.5795, 39.8283], zoom: 3 },
  selection: { center: [-74.006, 40.7128], zoom: 12 },
  layers: { center: [-98.5795, 39.8283], zoom: 4 },
  facets: { center: [-74.006, 40.7128], zoom: 11 },
  popup: { center: [-122.3421, 47.6101], zoom: 12 },
  static: { center: [-74.006, 40.7128], zoom: 11 },
};

let pendingDemoCameraMode = null;

function applyPendingDemoCamera() {
  if (!pendingDemoCameraMode) return;
  const liveMap = mcp.getLiveMap();
  if (!liveMap) return;
  if (
    typeof liveMap.isStyleLoaded === 'function'
    && !liveMap.isStyleLoaded()
  ) return;

  const modeName = pendingDemoCameraMode;
  pendingDemoCameraMode = null;
  const mode = demoModes[modeName] ?? demoModes.overview;
  if (modeName === 'fit-bounds' && liveMap.fitBounds) {
    liveMap.fitBounds([-125.0, 24.5, -66.5, 49.5], { padding: 48, duration: 800 });
  } else {
    liveMap.jumpTo?.({
      center: mode.center,
      zoom: mode.zoom,
      pitch: 0,
      bearing: 0,
    });
  }
  syncSavedScopeH3(liveMap);
  repaintLiveMap(liveMap);
}

function clearDemoChildren() {
  Array.from(mapElement.children).forEach((child) => {
    const tagName = child.tagName?.toLowerCase();
    if (
      tagName !== 'ws-control-navigation'
      && tagName !== 'ws-control-layer-toggles'
      && tagName !== 'ws-control-actions'
    ) {
      child.remove();
    }
  });
}

function repaintLiveMap(liveMap) {
  if (!liveMap) return;
  liveMap.resize?.();
  liveMap.redraw?.();
  liveMap.triggerRepaint?.();
  requestAnimationFrame(() => {
    liveMap.resize?.();
    liveMap.redraw?.();
    liveMap.triggerRepaint?.();
  });
  window.setTimeout(() => {
    liveMap.resize?.();
    liveMap.redraw?.();
    liveMap.triggerRepaint?.();
  }, 300);
}

function applyDemoMode(modeName) {
  const mode = demoModes[modeName] ?? demoModes.overview;
  clearDemoChildren();

  if (modeName === 'static') {
    mapElement.removeAttribute('interactive');
  } else {
    mapElement.setAttribute('interactive', '');
  }

  if (modeName === 'selection') {
    const point = document.createElement('ws-point');
    point.setAttribute('lat', '40.7128');
    point.setAttribute('lng', '-74.006');
    point.setAttribute('point-id', 'nyc-center');
    point.setAttribute('point-name', 'New York City');
    point.setAttribute('color', '#18181b');
    point.setAttribute('size', '12');
    mapElement.append(point);
  }

  if (modeName === 'popup') {
    const popup = document.createElement('ws-popup');
    popup.setAttribute('lat', '47.6101');
    popup.setAttribute('lng', '-122.3421');
    popup.setAttribute('content', '<h4>Seattle demo</h4><p>Lazy popup</p>');
    popup.setAttribute('anchor', 'bottom');
    popup.setAttribute('close-button', 'true');
    mapElement.append(popup);
  }

  pendingDemoCameraMode = modeName;
  applyPendingDemoCamera();

  const url = new URL(window.location.href);
  url.searchParams.set('demo', modeName);
  window.history.replaceState({}, '', url);
}

selectElement.addEventListener('change', () => applyDemoMode(selectElement.value));

const providerModes = {
  'open-maps': {
    provider: 'open-maps',
  },
  protomaps: {
    provider: 'protomaps',
  },
  carto: {
    provider: 'carto',
    styleUrls: {
      light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
    },
  },
  stadia: {
    provider: 'stadia',
    styleUrls: {
      light: 'https://tiles.stadiamaps.com/styles/alidade_smooth.json',
      dark: 'https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json',
    },
  },
  esri: { provider: 'esri' },
  here: { provider: 'here' },
  tomtom: { provider: 'tomtom' },
  azure: { provider: 'azure' },
  osm: { provider: 'osm' },
  maptiler: { provider: 'maptiler', styleUrls: { light: 'dataviz', dark: 'dataviz-dark' } },
  mapbox: {
    provider: 'mapbox',
    styleUrls: {
      light: 'mapbox://styles/mapbox/light-v11',
      dark: 'mapbox://styles/mapbox/dark-v11',
    },
  },
};

const credentialByProvider = new Map(
  (demoConfig.credentials ?? []).map((credential) => [credential.provider, credential]),
);

for (const button of document.querySelectorAll('[data-provider]')) {
  const providerName = button.dataset.provider;
  const credential = credentialByProvider.get(providerName);
  const unavailable = Boolean(credential && !credential.value?.trim());
  button.disabled = unavailable;
  button.setAttribute('aria-disabled', unavailable ? 'true' : 'false');
  if (unavailable) {
    button.title = `${providerName} needs ${credential.envName}`;
  }
}

let activeProviderName = 'open-maps';

function activeThemeName() {
  return mapElement.getAttribute('theme') === 'dark' ? 'dark' : 'light';
}

function styleUrlForMode(mode) {
  const theme = activeThemeName();
  return mode.styleUrls?.[theme] ?? mode.styleUrl ?? null;
}

async function applyProviderMode(providerName) {
  const mode = providerModes[providerName] ?? providerModes['open-maps'];

  document.querySelectorAll('[data-provider]').forEach((button) => {
    button.classList.toggle('active', button.dataset.provider === providerName);
  });

  const switched = await performanceLogger.measureProviderSwitch(providerName, async () => {
    if (providerName === 'maptiler' && !demoConfig.maptilerKey?.trim()) {
      return false;
    }
    if (providerName === 'mapbox' && !demoConfig.mapboxToken?.trim()) {
      return false;
    }
    const credentialGuards = {
      stadia: ['stadiaKey', 'STADIA_API_KEY'],
      here: ['hereKey', 'HERE_API_KEY'],
      tomtom: ['tomtomKey', 'TOMTOM_API_KEY'],
      azure: ['azureKey', 'AZURE_MAPS_KEY'],
    };
    const guard = credentialGuards[providerName];
    if (guard && !demoConfig[guard[0]]?.trim()) {
      return false;
    }
    if (typeof mapElement.setProvider === 'function') {
      return mapElement.setProvider(mode.provider, styleUrlForMode(mode));
    }
    if (mapElement.getAttribute('provider') !== mode.provider) {
      mapElement.setAttribute('provider', mode.provider);
      return true;
    }
    return true;
  });

  document.querySelectorAll('[data-provider]').forEach((button) => {
    button.classList.toggle(
      'active',
      switched && button.dataset.provider === providerName,
    );
  });

  if (!switched) {
    document.querySelectorAll('[data-provider]').forEach((button) => {
      button.classList.toggle('active', button.dataset.provider === activeProviderName);
    });
    return;
  }

  activeProviderName = providerName;

  const liveMap = mcp.getLiveMap();
  if (liveMap) {
    const demoMode = demoModes[selectElement.value] ?? demoModes.overview;
    const locationState = readUnifiedUrlState();
    if (locationState?.type) activeLocationType = locationState.type;
    const cameraCenter = locationState?.center ?? demoMode.center;
    const cameraZoom = locationState?.zoom ?? demoMode.zoom;
    const cameraPitch = locationState?.pitch ?? 0;
    const cameraBearing = locationState?.bearing ?? 0;
    liveMap.jumpTo({
      center: cameraCenter,
      zoom: cameraZoom,
      pitch: cameraPitch,
      bearing: cameraBearing,
    });
    repaintLiveMap(liveMap);
  }

  const url = new URL(window.location.href);
  url.searchParams.set('provider', providerName);
  window.history.replaceState({}, '', url);
}

document.querySelectorAll('[data-provider]').forEach((button) => {
  button.addEventListener('click', () => {
    void applyProviderMode(button.dataset.provider ?? 'open-maps');
  });
});

const params = new URLSearchParams(window.location.search);
const requestedDemo = params.get('demo') === 'mcp-chat'
  ? 'overview'
  : params.get('demo');
if (requestedDemo && demoModes[requestedDemo]) {
  selectElement.value = requestedDemo;
  applyDemoMode(requestedDemo);
}
mapElement.addEventListener('ws-map-ready', () => {
  if (requestedDemo && demoModes[requestedDemo]) {
    applyDemoMode(requestedDemo);
  }
}, { once: true });

const requestedProvider = params.get('provider');
const initialProvider =
  requestedProvider && providerModes[requestedProvider] ? requestedProvider : 'open-maps';
activeProviderName = initialProvider;
mapElement.addEventListener('ws-map-ready', () => {
  void applyProviderMode(initialProvider);
}, { once: true });
