import { setupMapsDemo } from './shared/bootstrap-maps.js';
import { createMcpChatController } from './shared/mcp-chat-controller.js';
import { createMapPerformanceLogger } from './shared/map-performance.js';
import { waystoneNotify } from '../src/core/utils/logger.ts';
import { addControlToMapInstance } from '../src/ui/components/map-control-ops.ts';
import { createMapThemeController } from '../src/ui/utils/map-surface/theme.ts';
import { encodeGeohash, decodeGeohash, geohashBounds } from '../src/core/utils/geohash/index.ts';
import { coordinatesToH3, h3ToCoordinates } from '../src/h3/src/geometry/core.ts';
import { h3ResolutionFromZoom } from '../src/h3/src/geometry/resolution-from-zoom.ts';
import { h3ToBoundary, h3ToPolygon } from '../src/h3/src/geometry/boundary.ts';
import { h3CoveragePolygonCollection } from '../src/h3/src/viewport/viewport-coverage.ts';
import { mapCameraScopeH3Cells, mapClickScopeH3Cells } from '../src/h3/src/viewport/map-camera-scope-cells.ts';
import { readMapViewportSizePx } from '../src/h3/src/viewport/h3-pan-lock-resolution-containing-viewport.ts';
import { createH3GridLayerController } from '../src/ui/utils/map-surface/h3-grid-layer-controller.ts';
import { readMapCamera } from '../src/core/utils/camera/index.ts';
import { createMapSession } from '../src/core/utils/map-session/index.ts';
import { createMemoryMapPersistPort } from '../src/core/utils/map-session/ports/memory-map-ports.ts';
import {
  bindMapControlEvents,
  bindMapSessionCamera,
  createMapSessionCameraView,
} from '../src/ui/map-session/index.ts';
import {
  activeReplayMark,
  bindMapSessionReplay,
  createMapReplay,
  droneStoryboard,
  applyMapReplayFrame,
  encodeMapReplayPath,
  encodeMapReplayTrack,
  replayRouteMarks,
  toMapUrl,
  trackAlongLine,
} from '../src/core/utils/replay/index.ts';
import { polylineLengthMeters } from '../src/core/utils/interpolation/index.ts';
import { DRIVING } from '../src/core/utils/logistics/traveler.ts';
import { createRouteVehicle } from '../src/core/utils/logistics/route-vehicle.ts';
import { calendarFor } from '../src/core/utils/calendar/index.ts';
import { routePresenceFor, stopsAlongLine } from '../src/core/utils/logistics/route-presence.ts';
import { makiSvg } from '../src/ui/icons/maki.ts';
import { routeHex, routeHexSvg } from '../src/core/utils/logistics/route-hex.ts';
import { STREET_DIP_ROUTE, streetDipTrack, US_ROUTES, usRouteTrack } from '../src/core/tests/unit/us-route-fixtures.ts';
import {
  DRIVE_ISOCHRONE_ROUTE,
  pickDriveIsochrone,
  startDriveIsochroneRoute,
  stopDriveIsochroneRoute,
} from './drive-isochrone-route.js';
const demoLog = waystoneNotify('demo');

const demoConfig = await setupMapsDemo({ useFullUi: true });

const mapSession = createMapSession({
  document: {
    id: 'demo',
    camera: {
      center: [-74.006, 40.7128],
      zoom: 11,
      pitch: 0,
      bearing: 0,
    },
    theme: 'light',
    layers: {},
    sources: {},
  },
  ports: {
    persist: createMemoryMapPersistPort(),
  },
});
let unbindSessionCamera = null;
let sessionBindGeneration = 0;
let mapSessionSeeded = false;

const mapElement = document.getElementById('ws-map-workspace-map');
const messagesElement = document.getElementById('ws-chat-messages');
const formElement = document.getElementById('ws-chat-form');
const inputElement = document.getElementById('ws-chat-input');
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

let clickedScopeCells = null;

function syncClickedScopeH3(liveMap) {
  if (!liveMap) return;
  const enabled = mapElement.getAttribute('saved-scope-enabled') !== 'false';
  if (!enabled || !clickedScopeCells) {
    innerH3Grid.removeLayers(liveMap);
    outerH3Grid.removeLayers(liveMap);
    return;
  }
  innerH3Grid.ensureLayers(liveMap);
  innerH3Grid.setData(
    liveMap,
    h3CoveragePolygonCollection([clickedScopeCells.inner], { maxFeatures: 1 }),
  );
  outerH3Grid.ensureLayers(liveMap);
  outerH3Grid.setData(
    liveMap,
    h3CoveragePolygonCollection([clickedScopeCells.outer], { maxFeatures: 1 }),
  );
}

function applyClickedScope(lng, lat) {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  if (!liveMap?.getCenter || typeof liveMap.getZoom !== 'function') return;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
  const center = liveMap.getCenter();
  const zoom = liveMap.getZoom();
  if (!center || !Number.isFinite(zoom)) return;
  clickedScopeCells = mapClickScopeH3Cells(
    { center: [center.lng, center.lat], zoom },
    [lng, lat],
    readMapViewportSizePx(liveMap),
  );
  writeClickedScopeInspector();
  syncClickedScopeH3(liveMap);
}

function clearClickedScope() {
  if (!clickedScopeCells) return;
  clickedScopeCells = null;
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  syncClickedScopeH3(liveMap);
  if (liveMap) syncMapInspector(liveMap);
}

function applyChatSelection(selection) {
  const coordinates = selection?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    clearClickedScope();
    return;
  }
  applyClickedScope(coordinates[0], coordinates[1]);
}

function writeClickedScopeInspector() {
  const inner = clickedScopeCells?.inner ?? '';
  const outer = clickedScopeCells?.outer ?? '';
  if (h3InputElement) h3InputElement.value = inner.replace(/f+$/, '');
  if (outerH3InputElement) outerH3InputElement.value = outer.replace(/f+$/, '');
  if (outerGeohashInputElement) {
    outerGeohashInputElement.value = outer ? (outerGeohashForH3Outer(outer) ?? '') : '';
  }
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

  writeInspectorInput(latInputElement, lat.toFixed(3));
  writeInspectorInput(lngInputElement, lng.toFixed(3));
  writeInspectorInput(zoomInputElement, (Math.round(zoom * 100) / 100).toFixed(2));
  writeInspectorInput(pitchInputElement, (Math.round(pitch * 10) / 10).toFixed(1));
  writeInspectorInput(bearingInputElement, (Math.round(bearing * 10) / 10).toFixed(1));
  writeInspectorInput(geohashInputElement, innerGeohash);
  writeCameraScopeInspector(liveMap, lng, lat, zoom);
}

function writeInspectorInput(input, value) {
  if (!input || document.activeElement === input) return;
  input.value = value;
}

function writeCameraScopeInspector(liveMap, lng, lat, zoom) {
  let scope;
  try {
    scope = mapCameraScopeH3Cells(
      { center: [lng, lat], zoom },
      readMapViewportSizePx(liveMap),
    );
  } catch {
    return;
  }
  writeInspectorInput(h3InputElement, scope.inner.replace(/f+$/, ''));
  writeInspectorInput(outerH3InputElement, scope.outer.replace(/f+$/, ''));
  writeInspectorInput(outerGeohashInputElement, outerGeohashForH3Outer(scope.outer) ?? '');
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
      syncClickedScopeH3(liveMap);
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

function publishChatIdea(phase, idea, subject) {
  const detail = { idea };
  if (subject) detail.subject = subject;
  demoLog.event(`map.chat.${phase}.${idea}`, detail);
  mapElement.dispatchEvent(new CustomEvent(`ws-chat-${phase}-${idea}`, { bubbles: true, detail }));
}

const mcp = createMcpChatController({
  mapElement,
  messagesElement,
  formElement,
  inputElement,
  onThemeChange(themeName) {
    if (themeController.getThemeName() === themeName) return;
    themeController.setThemeName(themeName);
  },
  onSelectionChange: applyChatSelection,
  onIdea: publishChatIdea,
  getReplay() {
    return {
      record: recordReplay,
      stop: stopReplay,
      play: playReplay,
      pause: pauseReplay,
      load: loadReplayEncoding,
      status: readReplayStatus,
    };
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

function bindMapInspector(liveMap) {
  if (!liveMap?.on || liveMap.__wsInspectorBound) return;
  liveMap.__wsInspectorBound = true;
  applyInitialLocation(liveMap);
  syncMapInspector(liveMap);
  attachMapInspectorInputs(liveMap);
  let inspectorFrame = 0;
  liveMap.on('move', () => {
    if (inspectorFrame) return;
    inspectorFrame = requestAnimationFrame(() => {
      inspectorFrame = 0;
      syncMapInspector(liveMap);
    });
  });
  liveMap.on('moveend', () => {
    const center = liveMap.getCenter?.();
    if (center && replay.getPlayback() !== 'playing') {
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
}

mapElement.addEventListener('ws-map-ready', () => {
  bindMapInspector(typeof mapElement.getMap === 'function' ? mapElement.getMap() : null);
});
bindMapInspector(typeof mapElement.getMap === 'function' ? mapElement.getMap() : null);

let navigationElement = mapElement.querySelector('ws-control-navigation');
let layerTogglesElement = mapElement.querySelector('ws-control-layer-toggles');
let actionsElement = mapElement.querySelector('ws-control-actions');

async function syncSessionFromMap(liveMap) {
  const camera = readMapCamera(liveMap);
  if (!camera) return;
  await mapSession.dispatch({ type: 'camera.sync', camera });
}

async function bindDemoSession(liveMap) {
  if (!liveMap) return;
  const generation = ++sessionBindGeneration;
  unbindSessionCamera?.();
  unbindSessionCamera = null;
  await syncSessionFromMap(liveMap);
  if (generation !== sessionBindGeneration) return;
  mapSession.attachView(createMapSessionCameraView(liveMap));
  unbindSessionCamera = bindMapSessionCamera(mapSession, liveMap);
  if (mapSessionSeeded) return;
  mapSessionSeeded = true;
  await mapSession.dispatch({ type: 'camera.save' });
}

function handleMapPoint(lngLat) {
  if (!lngLat || !Number.isFinite(lngLat.lng) || !Number.isFinite(lngLat.lat)) return;
  applyClickedScope(lngLat.lng, lngLat.lat);
  void mcp.callTool('map.select', {
    selection: {
      id: 'map-click',
      kind: 'place',
      coordinates: [lngLat.lng, lngLat.lat],
    },
  }).catch((error) => {
    demoLog.warn('Map click MCP select failed', error instanceof Error ? error.message : String(error));
  });
}

async function saveMapView() {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  await syncSessionFromMap(liveMap);
  const state = await mapSession.dispatch({ type: 'camera.save' });
  demoLog.event('map.camera.save', state.savedCamera ?? undefined);
}

const replay = createMapReplay();
const replayBinding = bindMapSessionReplay(mapSession, replay);
const replayStatusElement = document.getElementById('ws-replay-status');
const replayRecordElement = document.getElementById('ws-replay-record');
const replayPlayElement = document.getElementById('ws-replay-play');

let replayBeat = null;
let replayIndex = -1;
let replayScrubbing = false;
let replaySeeking = false;
let replayTickCount = -1;

function formatReplayClock(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function renderReplayTicks(count) {
  const host = document.getElementById('ws-replay-ticks');
  if (!host || count === replayTickCount) return;
  replayTickCount = count;
  host.replaceChildren();
  if (count < 2) return;
  const marks = Math.min(count, 48);
  for (let index = 0; index < marks; index += 1) {
    const tick = document.createElement('span');
    const at = marks === 1 ? 0 : index / (marks - 1);
    tick.style.left = `${at * 100}%`;
    const stride = Math.max(1, Math.round(marks / 8));
    if (index === 0 || index === marks - 1 || index % stride === 0) tick.className = 'is-major';
    host.append(tick);
  }
}

function paintReplayScrub(scrub) {
  const max = Number(scrub.max);
  const value = Number(scrub.value);
  const pct = max > 0 ? (Math.min(max, Math.max(0, value)) / max) * 100 : 0;
  scrub.style.setProperty('--ws-scrub', `${pct}%`);
}

function renderReplayStatus() {
  const frames = replay.getTrack().frames;
  const recording = replayBinding.isRecording();
  const playback = replay.getPlayback();
  const label = recording ? 'Recording' : playback === 'playing' ? 'Playing' : playback === 'paused' ? 'Paused' : 'Idle';
  if (!replayScrubbing && recording) replayIndex = Math.max(0, frames.length - 1);
  const shown = replayIndex >= 0 && replayIndex < frames.length
    ? replayIndex
    : playback === 'playing'
      ? 0
      : Math.max(0, frames.length - 1);
  const beat = frames[shown] ?? replayBeat ?? frames[frames.length - 1];
  const startAt = frames[0]?.at ?? 0;
  const endAt = frames[frames.length - 1]?.at ?? startAt;
  const clock = document.getElementById('ws-replay-clock');
  const duration = document.getElementById('ws-replay-duration');
  const scrub = document.getElementById('ws-replay-scrub');
  const timeline = document.getElementById('ws-timeline');
  if (clock) clock.textContent = formatReplayClock((beat?.at ?? startAt) - startAt);
  if (duration) duration.textContent = formatReplayClock(endAt - startAt);
  if (timeline) timeline.dataset.playback = recording ? 'recording' : playback;
  if (scrub instanceof HTMLInputElement && !replayScrubbing) {
    const max = Math.max(0, frames.length - 1);
    scrub.max = String(max);
    scrub.value = String(Math.min(max, Math.max(0, shown)));
    scrub.disabled = frames.length < 2;
    paintReplayScrub(scrub);
  }
  renderReplayTicks(frames.length);
  if (replayStatusElement) replayStatusElement.textContent = `${label} · ${frames.length}`;
  replayRecordElement?.setAttribute('aria-pressed', recording ? 'true' : 'false');
  replayPlayElement?.setAttribute('aria-pressed', playback === 'playing' ? 'true' : 'false');
}

function readReplayStatus() {
  return {
    recording: replayBinding.isRecording(),
    playback: replay.getPlayback(),
    frames: replay.getTrack().frames.length,
    encoding: replay.encode(),
  };
}

let loggedReplayFrames = 0;

function publishReplay(action) {
  const detail = {
    action,
    recording: replayBinding.isRecording(),
    playback: replay.getPlayback(),
    frames: replay.getTrack().frames.length,
  };
  demoLog.event(`map.replay.${action}`, detail);
  mapElement.dispatchEvent(new CustomEvent(`ws-replay-${action}`, { bubbles: true, detail }));
  renderReplayStatus();
}

function replayFrameDetail(frame, index) {
  const [lng, lat] = frame.camera.center;
  const layers = Object.values(frame.layers)
    .map((layer) => `${layer.id}:${layer.visible ? 'on' : 'off'}`)
    .join(',');
  return {
    index,
    at: frame.at,
    lng: Number(lng.toFixed(5)),
    lat: Number(lat.toFixed(5)),
    zoom: Number(frame.camera.zoom.toFixed(2)),
    pitch: Number(frame.camera.pitch.toFixed(1)),
    bearing: Number(frame.camera.bearing.toFixed(1)),
    theme: frame.theme,
    selection: frame.selection?.id ?? null,
    layers: layers || null,
  };
}

function replayMovementNames(previous, frame) {
  if (!previous) return ['camera'];
  const names = [];
  const [lng, lat] = frame.camera.center;
  const [previousLng, previousLat] = previous.camera.center;
  if (Math.abs(lng - previousLng) > 1e-5 || Math.abs(lat - previousLat) > 1e-5) names.push('pan');
  if (Math.abs(frame.camera.zoom - previous.camera.zoom) > 1e-4) names.push('zoom');
  if (Math.abs(frame.camera.pitch - previous.camera.pitch) > 1e-2) names.push('pitch');
  if (Math.abs(frame.camera.bearing - previous.camera.bearing) > 1e-2) names.push('bearing');
  if ((frame.selection?.id ?? null) !== (previous.selection?.id ?? null)) names.push('selection');
  if (frame.theme !== previous.theme) names.push('theme');
  const layers = replayFrameDetail(frame, 0).layers;
  const previousLayers = replayFrameDetail(previous, 0).layers;
  if (layers !== previousLayers) names.push('layer');
  return names.length > 0 ? names : ['camera'];
}

function logReplayMovements(phase, frame, index, previous) {
  const detail = replayFrameDetail(frame, index);
  for (const movement of replayMovementNames(previous, frame)) {
    demoLog.event(`map.replay.${phase}.${movement}`, { ...detail, movement });
    mapElement.dispatchEvent(new CustomEvent(`ws-replay-${phase}-${movement}`, {
      bubbles: true,
      detail: { ...detail, movement },
    }));
  }
}

function replayInputElement() {
  const element = document.getElementById('ws-replay-input');
  return element instanceof HTMLInputElement ? element : null;
}

function replayLinkBytes(value) {
  return new TextEncoder().encode(value).length;
}

let copiedReplayText = '';
let copiedReplayHold = false;
let copiedReplayTimer = 0;

function renderReplayCopyState() {
  const button = document.getElementById('ws-replay-paste');
  const input = replayInputElement();
  if (!(button instanceof HTMLButtonElement) || !input) return;
  const copied = copiedReplayHold || (copiedReplayText.length > 0 && input.value === copiedReplayText);
  button.classList.toggle('is-copied', copied);
  button.title = copied ? 'Copied' : 'Copy';
  button.setAttribute('aria-label', copied ? 'Replay link copied' : 'Copy replay link');
}

function renderReplayLinkBytes() {
  const input = replayInputElement();
  const label = document.getElementById('ws-replay-bytes');
  if (!input || !label) return;
  label.textContent = `${replayLinkBytes(input.value)} B`;
  renderReplayCopyState();
  paintReplayMark();
}

let replayMarkStyle = { color: '', spanKm: 0 };
let paintedReplaySvg = '';

function clearReplayMark() {
  replayMarkStyle = { color: '', spanKm: 0 };
  paintedReplaySvg = '';
}

function setReplayMark(color = '', spanKm = 0) {
  replayMarkStyle = {
    color,
    spanKm: Number.isFinite(spanKm) && spanKm > 0 ? spanKm : 0,
  };
  paintedReplaySvg = '';
  paintReplayMark();
}

function paintReplayMark() {
  const host = document.getElementById('ws-replay-mark');
  const input = replayInputElement();
  if (!host || !input) return;
  const code = input.value.trim();
  if (!code) {
    host.hidden = true;
    host.replaceChildren();
    host.removeAttribute('title');
    input.classList.remove('has-mark');
    paintedReplaySvg = '';
    return;
  }
  const mark = routeHex(code, {
    ...(replayMarkStyle.color ? { color: replayMarkStyle.color } : {}),
    ...(replayMarkStyle.spanKm > 0 ? { spanKm: replayMarkStyle.spanKm } : {}),
  });
  const svg = routeHexSvg(mark);
  host.hidden = false;
  host.title = 'Replay';
  input.classList.add('has-mark');
  if (svg === paintedReplaySvg) return;
  paintedReplaySvg = svg;
  host.innerHTML = svg;
}

function replayLinkText() {
  const input = replayInputElement();
  const value = input?.value ?? '';
  return value.length > 0 ? value : toMapUrl(replay.encode());
}

function copyReplayTextSync(text) {
  const input = replayInputElement();
  if (!input) return false;
  if (input.value !== text) input.value = text;
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const scrollLeft = input.scrollLeft;
  input.focus();
  input.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  if (typeof start === 'number' && typeof end === 'number') input.setSelectionRange(start, end);
  input.scrollLeft = scrollLeft;
  const button = document.getElementById('ws-replay-paste');
  if (button instanceof HTMLButtonElement) button.focus();
  return copied;
}

function showReplayCopied(text) {
  copiedReplayText = text;
  copiedReplayHold = true;
  window.clearTimeout(copiedReplayTimer);
  copiedReplayTimer = window.setTimeout(() => {
    copiedReplayHold = false;
    renderReplayCopyState();
  }, 2000);
  renderReplayLinkBytes();
}

async function copyReplayLink() {
  const text = replayLinkText();
  const pending = navigator.clipboard?.writeText
    ? navigator.clipboard.writeText(text)
    : Promise.reject(new Error('Clipboard API unavailable'));
  const copiedNow = copyReplayTextSync(text);
  if (copiedNow) showReplayCopied(text);
  try {
    await pending;
    if (!copiedNow) showReplayCopied(text);
  } catch (error) {
    if (!copiedNow) {
      demoLog.warn('Clipboard write failed', error instanceof Error ? error.message : String(error));
      throw error instanceof Error ? error : new Error('Replay link was not copied');
    }
  }
  publishReplay('copy');
}

let shownReplayEncoding = '';

function syncReplayInput() {
  const input = replayInputElement();
  if (!input) return;
  const encoding = toMapUrl(replay.encode());
  const editing = document.activeElement === input
    && input.value !== shownReplayEncoding
    && input.value !== encoding;
  if (!editing) {
    if (input.value !== encoding) input.value = encoding;
    shownReplayEncoding = encoding;
    input.scrollLeft = input.scrollWidth;
  }
  renderReplayLinkBytes();
}

function logNewReplaySamples() {
  const frames = replay.getTrack().frames;
  while (loggedReplayFrames < frames.length) {
    const index = loggedReplayFrames;
    logReplayMovements('record', frames[index], index, frames[index - 1] ?? null);
    loggedReplayFrames += 1;
  }
  syncReplayInput();
}

function recordReplay() {
  followReplayInteraction = true;
  replayBinding.stopPlayback();
  replayBinding.start();
  publishReplay('record');
  logNewReplaySamples();
}

function freezeLiveMap() {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  liveMap?.stop?.();
}

function stopReplay() {
  followReplayInteraction = false;
  freezeLiveMap();
  stopRouteVehicle();
  stopVehicleTween();
  replayBinding.stopPlayback();
  replayBinding.stop();
  replayIndex = -1;
  clearReplayMarks();
  publishReplay('stop');
  syncReplayInput();
}

let followReplayInteraction = true;

function continueReplay() {
  if (!followReplayInteraction || replay.getPlayback() === 'playing') return;
  replayBinding.start();
  logNewReplaySamples();
  renderReplayStatus();
}

const REPLAY_MARK_SOURCE = 'ws-replay-marks';
const REPLAY_MARK_LAYER = 'ws-replay-marks-circle';
const REPLAY_HEX_SOURCE = 'ws-replay-mark-hex';
const REPLAY_HEX_FILL = 'ws-replay-mark-hex-fill';
const REPLAY_HEX_LINE = 'ws-replay-mark-hex-line';
const REPLAY_MARK_COLOR = '#1e40af';

let replayMarks = [];
let replayMarkActive = -1;
let replayMarkResolution = 6;
let replayMarkMode = 'opacity';
let replayMarkPaintQueued = false;

function emptyFeatureCollection() {
  return { type: 'FeatureCollection', features: [] };
}

function showReplayMarks() {
  const frames = replay.getTrack().frames;
  if (followRoad && routeLine) {
    replayMarks = [];
  } else {
    const shaped = droneStoryboard(frames);
    const centers = (shaped ?? frames).map((frame) => frame.camera.center);
    replayMarks = replayRouteMarks(centers);
  }
  replayMarkActive = -1;
  paintReplayMarks();
}

function emphasizeReplayMark(center, zoom) {
  const active = activeReplayMark(replayMarks, center);
  const resolution = replayMarkResolutionFor(zoom);
  if (active === replayMarkActive && resolution === replayMarkResolution) return;
  replayMarkActive = active;
  replayMarkResolution = resolution;
  paintReplayMarks();
}

function replayMarkResolutionFor(zoom) {
  const value = Number(zoom);
  return h3ResolutionFromZoom(Number.isFinite(value) ? value : 8, { min: 3, max: 8 });
}

function clearReplayMarks() {
  replayMarks = [];
  replayMarkActive = -1;
  paintReplayMarks();
}

function replayMarkFeatures() {
  const emphasizeOpacity = replayMarkMode === 'opacity';
  return {
    type: 'FeatureCollection',
    features: replayMarks.map((center, index) => ({
      type: 'Feature',
      properties: { emphasis: emphasizeOpacity && index === replayMarkActive ? 1 : 0 },
      geometry: { type: 'Point', coordinates: center },
    })),
  };
}

function replayHexFeatures() {
  if (replayMarkMode !== 'hex') return emptyFeatureCollection();
  const center = replayMarks[replayMarkActive];
  if (!center) return emptyFeatureCollection();
  const cell = coordinatesToH3(replayMarkResolution)([center[1], center[0]]);
  const polygon = h3ToPolygon(cell);
  if (!polygon) return emptyFeatureCollection();
  return {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: {}, geometry: polygon }],
  };
}

function paintReplayMarks() {
  const map = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  if (!map) return;
  if (typeof map.isStyleLoaded === 'function' && !map.isStyleLoaded()) {
    if (!replayMarkPaintQueued && typeof map.once === 'function') {
      replayMarkPaintQueued = true;
      map.once('idle', () => {
        replayMarkPaintQueued = false;
        paintReplayMarks();
      });
    }
    return;
  }
  ensureReplayMarkLayers(map);
  map.getSource(REPLAY_MARK_SOURCE)?.setData(replayMarkFeatures());
  map.getSource(REPLAY_HEX_SOURCE)?.setData(replayHexFeatures());
  raiseRoutePoints(map);
  map.setPaintProperty(REPLAY_MARK_LAYER, 'circle-stroke-width', 0);
  map.setPaintProperty(REPLAY_MARK_LAYER, 'circle-color', REPLAY_MARK_COLOR);
  if (replayMarkMode === 'hex') {
    map.setPaintProperty(REPLAY_MARK_LAYER, 'circle-opacity', 0.45);
    map.setPaintProperty(REPLAY_MARK_LAYER, 'circle-radius', 5);
  } else {
    map.setPaintProperty(REPLAY_MARK_LAYER, 'circle-opacity', [
      'interpolate', ['linear'], ['get', 'emphasis'], 0, 0.22, 1, 0.95,
    ]);
    map.setPaintProperty(REPLAY_MARK_LAYER, 'circle-radius', [
      'interpolate', ['linear'], ['get', 'emphasis'], 0, 5, 1, 9,
    ]);
  }
}

function ensureReplayMarkLayers(map) {
  if (!map.getSource(REPLAY_MARK_SOURCE)) {
    map.addSource(REPLAY_MARK_SOURCE, { type: 'geojson', data: emptyFeatureCollection() });
  }
  if (!map.getSource(REPLAY_HEX_SOURCE)) {
    map.addSource(REPLAY_HEX_SOURCE, { type: 'geojson', data: emptyFeatureCollection() });
  }
  if (!map.getLayer(REPLAY_HEX_FILL)) {
    map.addLayer({
      id: REPLAY_HEX_FILL,
      type: 'fill',
      source: REPLAY_HEX_SOURCE,
      paint: { 'fill-color': REPLAY_MARK_COLOR, 'fill-opacity': 0.28 },
    });
  }
  if (!map.getLayer(REPLAY_HEX_LINE)) {
    map.addLayer({
      id: REPLAY_HEX_LINE,
      type: 'line',
      source: REPLAY_HEX_SOURCE,
      paint: { 'line-color': REPLAY_MARK_COLOR, 'line-width': 2 },
    });
  }
  if (!map.getLayer(REPLAY_MARK_LAYER)) {
    map.addLayer({
      id: REPLAY_MARK_LAYER,
      type: 'circle',
      source: REPLAY_MARK_SOURCE,
      paint: {
        'circle-radius': 5,
        'circle-color': REPLAY_MARK_COLOR,
        'circle-stroke-width': 0,
        'circle-opacity': 0.22,
      },
    });
  }
}

function raiseRoutePoints(map) {
  if (map.getLayer?.(REPLAY_MARK_LAYER)) map.moveLayer(REPLAY_MARK_LAYER);
}

function playReplay() {
  const frames = replay.getTrack().frames;
  if (frames.length === 0) {
    demoLog.warn('No map replay to play');
    return;
  }
  const resumeAt = replayIndex > 0 && replayIndex < frames.length - 1 ? frames[replayIndex]?.at : undefined;
  showReplayMarks();
  replayBinding.play({
    ease: replayEase,
    followFrames: followRoad,
    ...(resumeAt == null ? {} : { from: resumeAt }),
    onFrame: (frame, index) => {
      replayBeat = frame;
      replayIndex = index;
      emphasizeReplayMark(frame.camera.center, frame.camera.zoom);
      tweenVehicleStep(index);
      const previous = replay.getTrack().frames[index - 1] ?? null;
      logReplayMovements('play', frame, index, previous);
      renderReplayStatus();
    },
    onEnd: () => {
      replayBeat = null;
      replayIndex = -1;
      publishReplay('end');
      continueReplay();
    },
  });
  publishReplay('play');
}

async function seekReplay(index) {
  const frames = replay.getTrack().frames;
  if (frames.length === 0) return;
  const clamped = Math.min(frames.length - 1, Math.max(0, index));
  if (replay.getPlayback() === 'playing') replayBinding.pause();
  if (replayBinding.isRecording()) {
    followReplayInteraction = false;
    replayBinding.stop();
  }
  const shaped = droneStoryboard(frames);
  const frame = shaped?.[clamped] ?? frames[clamped];
  if (!frame) return;
  replayBeat = frame;
  replayIndex = clamped;
  replaySeeking = true;
  try {
    await applyMapReplayFrame(mapSession, frame, null, 'linear');
  } finally {
    replaySeeking = false;
  }
  emphasizeReplayMark(frame.camera.center, frame.camera.zoom);
  stopVehicleTween();
  const progress = frameProgress(frame, clamped);
  placeVehicle(progress);
  syncRouteClock(progress);
  renderReplayStatus();
}

function pauseReplay() {
  freezeLiveMap();
  replayBinding.pause();
  publishReplay('pause');
}

function alignReplayClock() {
  const track = replay.getTrack();
  const last = track.frames[track.frames.length - 1];
  if (!last) return;
  const shift = Date.now() - last.at;
  if (Math.abs(shift) < 60_000) return;
  replay.load({
    version: track.version,
    mapId: track.mapId,
    frames: track.frames.map((frame) => ({
      ...frame,
      at: frame.at + shift,
      camera: {
        ...frame.camera,
        ...(frame.camera.at === undefined ? {} : { at: frame.camera.at + shift }),
      },
    })),
  });
}

function isReplayEncoding(value) {
  const text = value.trim();
  if (text.startsWith('{') || /^wsr\d+\./.test(text)) return true;
  if (!/^map:\/\//i.test(text)) return false;
  try {
    const url = new URL(text);
    if (url.protocol !== 'map:') return false;
    if (url.hostname === 'replay') return /^\/wsr[1-4]\./.test(url.pathname);
    return url.pathname === '' && /^[A-Za-z0-9_-]+$/.test(url.hostname);
  } catch {
    return false;
  }
}

function loadReplayEncoding(value, keepRoad = false) {
  if (!keepRoad) followRoad = false;
  const text = value.trim();
  if (!isReplayEncoding(text)) {
    const error = new Error('Replay encoding was not recognized');
    demoLog.warn(error.message);
    throw error;
  }
  try {
    replayBinding.stopPlayback();
    replay.load(text);
    alignReplayClock();
  } catch (error) {
    demoLog.warn('Replay encoding is invalid', error instanceof Error ? error.message : String(error));
    throw error;
  }
  loggedReplayFrames = replay.getTrack().frames.length;
  followReplayInteraction = true;
  replayBeat = null;
  replayIndex = -1;
  replayTickCount = -1;
  publishReplay('load');
  syncReplayInput();
}

function applyPastedReplay(value) {
  const text = value.trim();
  if (!text) return;
  clearReplayMark();
  const input = replayInputElement();
  if (input) input.value = text;
  renderReplayLinkBytes();
  loadReplayEncoding(text);
  publishReplay('paste');
}

async function readReplayClipboard() {
  if (navigator.clipboard?.readText) {
    try {
      return await navigator.clipboard.readText();
    } catch (error) {
      demoLog.warn('Clipboard read failed', error instanceof Error ? error.message : String(error));
    }
  }
  return '';
}

async function pasteReplay() {
  applyPastedReplay(await readReplayClipboard());
}

let replayEase = 'smooth';
let followRoad = false;

const replayRoutesElement = document.getElementById('ws-replay-routes');
if (replayRoutesElement instanceof HTMLSelectElement) {
  const routeTracks = new Map();
  const addRoute = (name, track) => {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    replayRoutesElement.append(option);
    routeTracks.set(name, track);
  };
  for (const route of US_ROUTES) addRoute(route.name, route);
  addRoute(STREET_DIP_ROUTE, null);
  addRoute(DRIVE_ISOCHRONE_ROUTE, 'isochrone');
  let routeRequest = 0;
  replayRoutesElement.addEventListener('change', () => {
    const request = ++routeRequest;
    const name = replayRoutesElement.value;
    if (!name) {
      stopDriveIsochroneRoute(mapElement);
      return;
    }
    void loadReplayRoute(name, request);
  });

  async function loadReplayRoute(name, request) {
    if (name === DRIVE_ISOCHRONE_ROUTE) {
      showRoad(null);
      followRoad = false;
      stopReplay();
      setReplayMark('#2563eb');
      await startDriveIsochroneRoute(mapElement, {
        mapboxToken: demoConfig.mapboxToken,
        onStatus: pushToolNote,
        onDestination: (from, to) => travelInsideIsochrone(from, to, () => request === routeRequest),
      });
      return;
    }
    stopDriveIsochroneRoute(mapElement);
    const route = routeTracks.get(name);
    let track;
    if (route) {
      const driven = await drivingLine(route.from, route.to);
      if (request !== routeRequest) return;
      const line = driven?.path ?? null;
      const followed = line
        ? trackAlongLine(line, { mapId: 'demo' })
        : usRouteTrack(route);
      const path = line ?? [route.from, route.to];
      const storyMs = driven?.durationMs > 0 ? driven.durationMs : DRIVING.durationMs(polylineLengthMeters(path));
      setReplayMark(route.color, polylineLengthMeters(path) / 1000);
      routeLeg = routeStops(route.name, path);
      showRoad(path, route.color, null, storyMs);
      syncRoutePresence(0);
      followRoad = true;
      track = { ...followed, ease: replayEase };
    } else {
      showRoad(null);
      followRoad = false;
      track = streetDipTrack();
      const dipLine = track.frames.map((frame) => frame.camera.center);
      setReplayMark('', polylineLengthMeters(dipLine) / 1000);
    }
    if (request !== routeRequest) return;
    const encoding = followRoad
      ? encodeMapReplayTrack(track)
      : encodeMapReplayPath(track) ?? encodeMapReplayTrack(track);
    stopReplay();
    loadReplayEncoding(encoding, followRoad);
    playReplay();
  }
}

const ROAD_LINE_ID = 'ws-replay-road';

let routeLine = null;
let routeTraveler = null;
let routeLengthMeters = 0;
let routeStoryMs = 0;
let routeStoryAppliedMs = 0;
let routeLeg = null;

function routeStops(name, line) {
  const parts = name.split(' → ');
  return stopsAlongLine(line, {
    from: parts[0] ?? name,
    to: parts[1] ?? name,
  });
}

function syncRoutePresence(progress) {
  if (!routeLeg || !mapElement) return;
  routePresenceFor(mapElement).follow(routeLeg, progress);
}

function paintRoutePresence(presence) {
  const label = document.getElementById('ws-route-presence');
  if (!label) return;
  if (!presence) {
    label.textContent = '—';
    return;
  }
  label.replaceChildren();
  if (presence.mode === 'visiting' && presence.place.maki) {
    const icon = document.createElement('span');
    icon.className = 'ws-route-presence-icon';
    icon.innerHTML = makiSvg(presence.place.maki, 14);
    label.append(icon);
  }
  label.append(presence.mode === 'visiting' ? `Visiting ${presence.place.name}` : 'In transit');
}

if (mapElement) routePresenceFor(mapElement).subscribe(paintRoutePresence);

function showRoad(line, color = '#2563eb', traveler = null, storyMs = 0) {
  stopRouteVehicle();
  const existing = document.getElementById(ROAD_LINE_ID);
  routeLine = line && line.length >= 2 ? line : null;
  routeTraveler = routeLine ? traveler : null;
  routeLengthMeters = routeTraveler && routeLine ? polylineLengthMeters(routeLine) : 0;
  routeStoryMs = routeLine && storyMs > 0 ? storyMs : 0;
  routeStoryAppliedMs = 0;
  if (!routeLine) {
    existing?.remove();
    return;
  }
  const route = existing?.tagName === 'WS-ROUTE' ? existing : document.createElement('ws-route');
  if (existing && existing !== route) existing.remove();
  route.id = ROAD_LINE_ID;
  route.color = color;
  route.marker = routeTraveler?.marker ?? '▲';
  route.width = 7;
  route.points = routeLine;
  route.progress = 0;
  if (!route.isConnected) mapElement.append(route);
  stopVehicleTween();
  placeVehicle(0);
}

let vehicleTween = 0;
let routeVehicle = null;
let routeVehicleFrame = 0;

function stopRouteVehicle() {
  if (routeVehicleFrame) cancelAnimationFrame(routeVehicleFrame);
  routeVehicleFrame = 0;
  routeVehicle = null;
}

function startRouteVehicle(traveler, path, durationMs) {
  stopRouteVehicle();
  routeVehicle = createRouteVehicle(traveler, path, {
    ...(durationMs > 0 ? { durationMs } : {}),
    rate: () => (mapElement ? calendarFor(mapElement).rate() : 1),
  });
  routeVehicle.start(performance.now());
  const story = mapElement ? calendarFor(mapElement) : null;
  let appliedMs = 0;
  const tick = (now) => {
    if (!routeVehicle) return;
    const place = routeVehicle.place(now);
    const delta = place.elapsedMs - appliedMs;
    appliedMs = place.elapsedMs;
    if (delta > 0) story?.advance(delta);
    placeVehicle(place.progress);
    routeVehicleFrame = place.done ? 0 : requestAnimationFrame(tick);
  };
  routeVehicleFrame = requestAnimationFrame(tick);
  return routeVehicle;
}

function stopVehicleTween() {
  if (!vehicleTween) return;
  cancelAnimationFrame(vehicleTween);
  vehicleTween = 0;
}

function tweenVehicle(from, to, durationMs) {
  stopVehicleTween();
  if (!(durationMs > 0) || from === to) {
    placeVehicle(to);
    syncRouteClock(to);
    return;
  }
  const story = routeTraveler && mapElement ? calendarFor(mapElement) : null;
  let appliedMs = 0;
  let storyMs = 0;
  let last = performance.now();
  const tick = (now) => {
    const rate = story?.rate() ?? 1;
    const dt = Math.max(0, now - last);
    last = now;
    storyMs = Math.min(durationMs, storyMs + dt * rate);
    const delta = storyMs - appliedMs;
    appliedMs = storyMs;
    if (delta > 0) story?.advance(delta);
    const t = durationMs > 0 ? storyMs / durationMs : 1;
    const progress = from + (to - from) * t;
    placeVehicle(progress);
    syncRouteClock(progress);
    vehicleTween = t < 1 ? requestAnimationFrame(tick) : 0;
  };
  vehicleTween = requestAnimationFrame(tick);
}

function syncRouteClock(progress) {
  syncRoutePresence(progress);
  if (!(routeStoryMs > 0) || !mapElement) return;
  const target = routeStoryMs * Math.min(1, Math.max(0, progress));
  const delta = target - routeStoryAppliedMs;
  if (!(delta > 0)) return;
  routeStoryAppliedMs = target;
  calendarFor(mapElement).advance(delta);
}

function frameProgress(frame, index) {
  if (routeTraveler && routeLengthMeters > 0 && frame) {
    return routeTraveler.progress(routeLengthMeters, frame.at);
  }
  return replayProgress(index);
}

function tweenVehicleStep(index) {
  if (routeVehicle) return;
  const frames = replay.getTrack().frames;
  const to = frameProgress(frames[index], index);
  const from = index > 0 ? frameProgress(frames[index - 1], index - 1) : to;
  const current = frames[index];
  const previous = frames[index - 1];
  const duration = current && previous ? current.at - previous.at : 0;
  tweenVehicle(from, to, duration);
}

function replayProgress(index) {
  const count = replay.getTrack().frames.length;
  if (count <= 1) return 0;
  return index / (count - 1);
}

function placeVehicle(progress) {
  const route = document.getElementById(ROAD_LINE_ID);
  if (route) route.progress = progress;
}

function pushToolNote(text) {
  if (!messagesElement) return;
  const message = document.createElement('div');
  message.className = 'ws-chat-message tool';
  message.textContent = text;
  messagesElement.append(message);
  messagesElement.scrollTop = messagesElement.scrollHeight;
}

async function travelInsideIsochrone(from, to, isCurrent) {
  const driven = await drivingLine(from, to);
  if (!isCurrent()) return;
  const path = driven?.path ?? [from, to];
  showRoad(path, '#1d4ed8', DRIVING);
  setReplayMark('#1d4ed8', polylineLengthMeters(path) / 1000);
  stopReplay();
  const routedMs = driven?.durationMs ?? 0;
  const routed = routedMs > 0 ? createRouteVehicle(DRIVING, path, { durationMs: routedMs }) : null;
  const durationMs = routed && routed.kilometersPerHour >= DRIVING.kilometersPerHour ? routedMs : 0;
  const vehicle = startRouteVehicle(DRIVING, path, durationMs);
  const pace = Math.round(vehicle.kilometersPerHour);
  const minutes = Math.max(1, Math.round(vehicle.pathMeters / vehicle.metersPerSecond / 60));
  pushToolNote(`Driving at ${pace} km/h. About ${minutes} min on this road.`);
}

async function drivingLine(from, to) {
  const token = demoConfig.mapboxToken;
  if (!token) return null;
  const coordinates = `${from[0]},${from[1]};${to[0]},${to[1]}`;
  const url = new URL(`https://api.mapbox.com/directions/v5/mapbox/driving/${coordinates}`);
  url.searchParams.set('geometries', 'geojson');
  url.searchParams.set('overview', 'full');
  url.searchParams.set('access_token', token);
  try {
    const response = await fetch(url);
    if (!response.ok) {
      demoLog.warn('Road route unavailable', response.status);
      return null;
    }
    const data = await response.json();
    const route = data?.routes?.[0];
    const line = route?.geometry?.coordinates;
    if (!Array.isArray(line) || line.length < 2) return null;
    const path = line
      .filter((position) => Array.isArray(position) && Number.isFinite(position[0]) && Number.isFinite(position[1]))
      .map((position) => [position[0], position[1]]);
    if (path.length < 2) return null;
    const durationSeconds = Number(route.duration);
    return {
      path,
      durationMs: Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds * 1000 : 0,
    };
  } catch (error) {
    demoLog.warn('Road route unavailable', error instanceof Error ? error.message : String(error));
    return null;
  }
}

document.getElementById('ws-replay-record')?.addEventListener('click', recordReplay);
document.getElementById('ws-replay-stop')?.addEventListener('click', stopReplay);
document.getElementById('ws-replay-play')?.addEventListener('click', playReplay);
document.getElementById('ws-replay-pause')?.addEventListener('click', pauseReplay);
const replayScrubElement = document.getElementById('ws-replay-scrub');
replayScrubElement?.addEventListener('pointerdown', () => {
  replayScrubbing = true;
});
replayScrubElement?.addEventListener('pointerup', () => {
  replayScrubbing = false;
});
replayScrubElement?.addEventListener('pointercancel', () => {
  replayScrubbing = false;
});
replayScrubElement?.addEventListener('input', () => {
  if (!(replayScrubElement instanceof HTMLInputElement)) return;
  paintReplayScrub(replayScrubElement);
  void seekReplay(Number(replayScrubElement.value));
});
document.getElementById('ws-replay-paste')?.addEventListener('click', () => {
  void copyReplayLink().catch((error) => {
    demoLog.warn('Replay copy failed', error instanceof Error ? error.message : String(error));
  });
});
document.getElementById('ws-replay-input')?.addEventListener('input', renderReplayLinkBytes);
document.getElementById('ws-replay-input')?.addEventListener('paste', (event) => {
  const text = event.clipboardData?.getData('text') ?? '';
  if (!text.trim()) {
    void pasteReplay().catch((error) => {
      demoLog.warn('Replay paste failed', error instanceof Error ? error.message : String(error));
    });
    return;
  }
  event.preventDefault();
  try {
    applyPastedReplay(text);
  } catch {
    // loadReplayEncoding already reports the invalid encoding
  }
});
document.getElementById('ws-replay-input')?.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || !(event.currentTarget instanceof HTMLInputElement)) return;
  event.preventDefault();
  try {
    loadReplayEncoding(event.currentTarget.value);
  } catch {
    return;
  }
  playReplay();
});
mapSession.subscribe(() => {
  if (replaySeeking || !followReplayInteraction || replay.getPlayback() === 'playing') return;
  if (!replayBinding.isRecording()) replayBinding.start();
  renderReplayStatus();
  logNewReplaySamples();
});
replayInputElement()?.addEventListener('blur', () => {
  window.setTimeout(syncReplayInput, 0);
});
recordReplay();

async function snapMapView() {
  if (!mapSession.getState().savedCamera) {
    demoLog.warn('No saved map view');
    return;
  }
  const state = await mapSession.dispatch({ type: 'camera.revert' });
  demoLog.event('map.camera.revert', state.camera);
}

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
  actionsElement = document.createElement('ws-control-actions');
  actionsElement.setAttribute('position', 'bottom-right');
  actionsElement.setAttribute('aria-label', 'Map view actions');
  actionsElement.setAttribute(
    'actions',
    '[{"id":"save","label":"Save map view","icon":"save"},{"id":"snap","label":"Snap back to saved view","icon":"snap"}]',
  );

  mapElement.append(navigationElement, layerTogglesElement, actionsElement);

  requestAnimationFrame(surfaceDemoControls);
}

function surfaceDemoControls() {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  if (!liveMap || typeof liveMap.addControl !== 'function') return;

  if (mapElement.getAttribute('provider') === 'mapbox') return;

  for (const element of [navigationElement, layerTogglesElement, actionsElement]) {
    const control = element?.control;
    if (!control) continue;
    const position =
      element === navigationElement
        ? 'top-right'
        : element === layerTogglesElement
          ? 'bottom-left'
          : 'bottom-right';
    addControlToMapInstance(liveMap, control, position);
  }
}

mapElement.addEventListener('ws-map-ready', () => {
  requestAnimationFrame(surfaceDemoControls);
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  void bindDemoSession(liveMap);
});
mapElement.addEventListener('ws-map-style-load', () => {
  const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
  paintReplayMarks();
  syncClickedScopeH3(liveMap);
  requestAnimationFrame(surfaceDemoControls);
  void bindDemoSession(liveMap);
});
mapElement.addEventListener('ws-map-provider-change', (event) => {
  if (!event.detail?.success) return;
  rehydrateDemoControls();
  requestAnimationFrame(() => {
    const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
    syncClickedScopeH3(liveMap);
  });
});

bindMapControlEvents({
  element: mapElement,
  onAction(detail) {
    if (detail.id === 'save') void saveMapView();
    if (detail.id === 'snap') void snapMapView();
  },
  onToggle(detail) {
    if (detail.toggle !== 'savedScope') return;
    const liveMap = typeof mapElement.getMap === 'function' ? mapElement.getMap() : null;
    syncClickedScopeH3(liveMap);
  },
  onClick(detail) {
    if (pickDriveIsochrone(detail.lngLat)) return;
    handleMapPoint(detail.lngLat);
  },
  onLayerClick(detail) {
    if (pickDriveIsochrone(detail.lngLat)) return;
    handleMapPoint(detail.lngLat);
  },
});

mapElement.addEventListener('ws-map-provider-change', (event) => {
  const detail = event.detail ?? {};
  if (detail.success) {
    demoLog.event('map.provider.change', {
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

const providerModes = {
  'open-maps': {
    provider: 'open-maps',
    styleUrls: {
      light: 'https://tiles.openfreemap.org/styles/bright',
      dark: 'https://tiles.openfreemap.org/styles/dark',
    },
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

const providerTabs = document.getElementById('ws-provider-tabs');
const providerButtons = [...document.querySelectorAll('#ws-provider-tabs [data-provider]')];

for (const button of providerButtons) {
  const providerName = button.dataset.provider;
  const credential = credentialByProvider.get(providerName);
  const unavailable = Boolean(credential && !credential.value?.trim());
  button.disabled = unavailable;
  button.setAttribute('aria-disabled', unavailable ? 'true' : 'false');
  if (unavailable) {
    button.title = `${providerName} needs ${credential.envName}`;
  }
}

if (providerTabs) {
  const enabled = providerButtons.filter((button) => !button.disabled);
  const disabled = providerButtons.filter((button) => button.disabled);
  for (const button of [...enabled, ...disabled]) {
    providerTabs.appendChild(button);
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
    if (
      providerName === 'protomaps'
      && !demoConfig.protomapsKey?.trim()
      && !demoConfig.protomapsPmtilesUrl?.trim()
    ) {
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
  await mcp.setActiveProvider(providerName);

  const liveMap = mcp.getLiveMap();
  if (liveMap) {
    const locationState = readUnifiedUrlState();
    if (locationState?.type) activeLocationType = locationState.type;
    if (locationState?.center) {
      liveMap.jumpTo({
        center: locationState.center,
        zoom: locationState.zoom ?? liveMap.getZoom?.() ?? 11,
        pitch: locationState.pitch ?? 0,
        bearing: locationState.bearing ?? 0,
      });
      repaintLiveMap(liveMap);
    }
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
const requestedProvider = params.get('provider');
const initialProvider =
  requestedProvider && providerModes[requestedProvider] ? requestedProvider : 'open-maps';
activeProviderName = initialProvider;
mapElement.addEventListener('ws-map-ready', () => {
  void applyProviderMode(initialProvider);
}, { once: true });
