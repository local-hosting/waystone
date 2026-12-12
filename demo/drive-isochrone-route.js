import { coordinateInIsochrone } from '../src/core/utils/isochrone/index.ts';
import { ensureMapboxApiReady } from '../src/ui/bootstrap/ensure-map-ready.ts';
import { paintIsochroneElement } from '../src/ui/utils/isochrone-shape.ts';

export const DRIVE_ISOCHRONE_ROUTE = 'Austin · 20 min drive';

const ORIGIN = { lng: -97.7431, lat: 30.2672 };
const MINUTES = 20;
const ISO_ID = 'ws-drive-isochrone';
const ORIGIN_ID = 'ws-drive-origin';
const DEST_ID = 'ws-drive-destination';
const SOURCE_ID = 'ws-demo-drive-isochrone';

let generation = 0;
let active = false;
let picking = false;
let traveling = false;
let area = null;
let statusHandler = null;
let destinationHandler = null;
let paintTimer = 0;
let paintDeadline = 0;
let idleMap = null;
let idleHandler = null;

function note(text) {
  statusHandler?.(text);
}

function styleCanPaint(mapElement) {
  const map = mapElement.getMap?.();
  if (!map) return false;
  if (typeof map.isStyleLoaded === 'function' && map.isStyleLoaded()) return true;
  if (typeof map.loaded === 'function' && map.loaded()) return true;
  return false;
}

function whenMapReady(mapElement) {
  const start = Date.now();
  return new Promise((resolve) => {
    const tick = () => {
      if (styleCanPaint(mapElement) || Date.now() - start > 8000) {
        resolve();
        return;
      }
      window.setTimeout(tick, 100);
    };
    tick();
  });
}

function clearPaintWatch() {
  window.clearInterval(paintTimer);
  window.clearTimeout(paintDeadline);
  paintTimer = 0;
  paintDeadline = 0;
  idleMap?.off?.('idle', idleHandler);
  idleMap = null;
  idleHandler = null;
}

function centerOnOrigin(mapElement) {
  const map = mapElement.getMap?.();
  if (typeof map?.flyTo === 'function') {
    map.flyTo({ center: [ORIGIN.lng, ORIGIN.lat], zoom: 11, essential: true });
    return;
  }
  mapElement.flyTo?.(ORIGIN.lat, ORIGIN.lng, 11);
}

function walkCoordinates(coords, bounds) {
  if (!Array.isArray(coords)) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    bounds.minLng = Math.min(bounds.minLng, coords[0]);
    bounds.maxLng = Math.max(bounds.maxLng, coords[0]);
    bounds.minLat = Math.min(bounds.minLat, coords[1]);
    bounds.maxLat = Math.max(bounds.maxLat, coords[1]);
    return;
  }
  for (const child of coords) walkCoordinates(child, bounds);
}

function raiseArea(mapElement) {
  const map = mapElement.getMap?.();
  if (!map?.moveLayer) return;
  const fillId = `polygon-fill-${SOURCE_ID}`;
  const lineId = `polygon-stroke-${SOURCE_ID}`;
  if (map.getLayer?.(fillId)) map.moveLayer(fillId);
  if (map.getLayer?.(lineId)) map.moveLayer(lineId);
}

function frameArea(mapElement, collection) {
  const map = mapElement.getMap?.();
  if (!map?.fitBounds || !collection?.features) return;
  const bounds = { minLng: Infinity, minLat: Infinity, maxLng: -Infinity, maxLat: -Infinity };
  for (const feature of collection.features) walkCoordinates(feature.geometry?.coordinates, bounds);
  if (!Number.isFinite(bounds.minLng)) return;
  map.fitBounds(
    [[bounds.minLng, bounds.minLat], [bounds.maxLng, bounds.maxLat]],
    { padding: 72, duration: 900, maxZoom: 12.5 },
  );
}

function showPoint(mapElement, id, lng, lat, color) {
  let point = document.getElementById(id);
  if (!point) {
    point = document.createElement('ws-point');
    point.id = id;
    mapElement.append(point);
  }
  point.setAttribute('lat', String(lat));
  point.setAttribute('lng', String(lng));
  point.setAttribute('color', color);
  point.setAttribute('size', '11');
  point.setAttribute('stroke-color', '#ffffff');
  point.setAttribute('stroke-width', '2');
}

export function stopDriveIsochroneRoute(mapElement) {
  generation += 1;
  clearPaintWatch();
  active = false;
  picking = false;
  traveling = false;
  area = null;
  statusHandler = null;
  destinationHandler = null;
  mapElement?.classList.remove('ws-drive-pick');
  document.getElementById(ISO_ID)?.remove();
  document.getElementById(ORIGIN_ID)?.remove();
  document.getElementById(DEST_ID)?.remove();
}

export async function startDriveIsochroneRoute(mapElement, handlers) {
  stopDriveIsochroneRoute(mapElement);
  const token = generation;
  active = true;
  statusHandler = handlers.onStatus;
  destinationHandler = handlers.onDestination;
  mapElement.classList.add('ws-drive-pick');
  note('Centering on Austin and drawing a 20 minute driving area.');
  await whenMapReady(mapElement);
  if (token !== generation) return;
  centerOnOrigin(mapElement);
  showPoint(mapElement, ORIGIN_ID, ORIGIN.lng, ORIGIN.lat, '#1d4ed8');
  try {
    await ensureMapboxApiReady(handlers.mapboxToken);
  } catch (error) {
    if (token !== generation) return;
    note('Driving area is unavailable. A Mapbox token is required.');
    return;
  }
  if (token !== generation) return;
  const element = await paintIsochroneElement(mapElement, {
    lat: ORIGIN.lat,
    lng: ORIGIN.lng,
    time: MINUTES,
    mode: 'driving',
    render: 'polygon',
    sourceId: SOURCE_ID,
    color: '#2563eb',
    opacity: '0.34',
    strokeWidth: '2',
    strokeColor: '#1e3a8a',
  });
  if (token !== generation) {
    element.remove();
    return;
  }
  element.id = ISO_ID;
  const onLoaded = (event) => {
    if (token !== generation) return;
    const firstPaint = !area;
    area = event.detail?.data ?? null;
    picking = Boolean(area);
    clearPaintWatch();
    raiseArea(mapElement);
    frameArea(mapElement, area);
    if (firstPaint) note('Click a point inside the blue area to drive there.');
  };
  const onError = () => {
    if (token !== generation || area) return;
    picking = false;
  };
  element.addEventListener('isochrone-loaded', onLoaded);
  element.addEventListener('isochrone-error', onError);
  const paint = () => {
    if (token !== generation || area) {
      clearPaintWatch();
      return;
    }
    if (!styleCanPaint(mapElement)) return;
    void element.refresh();
  };
  paint();
  const map = mapElement.getMap?.();
  if (map?.on) {
    idleHandler = paint;
    idleMap = map;
    map.on('idle', idleHandler);
  }
  paintTimer = window.setInterval(paint, 400);
  paintDeadline = window.setTimeout(() => {
    if (token !== generation || area) return;
    clearPaintWatch();
    note('The driving area did not load. Check the Mapbox token and try the route again.');
  }, 8000);
}

export function pickDriveIsochrone(lngLat) {
  if (!active) return false;
  if (traveling) return true;
  const lat = lngLat?.lat;
  const lng = lngLat?.lng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return true;
  if (!picking || !area) {
    note('The drive-time area is still loading.');
    return true;
  }
  if (!coordinateInIsochrone(area, lat, lng)) {
    note('That point is outside the 20 minute drive. Pick somewhere inside the blue area.');
    return true;
  }
  const mapElement = document.getElementById(ISO_ID)?.parentElement;
  if (mapElement) showPoint(mapElement, DEST_ID, lng, lat, '#be123c');
  traveling = true;
  note('Driving to the point you picked.');
  const destination = destinationHandler;
  void Promise.resolve(destination?.([ORIGIN.lng, ORIGIN.lat], [lng, lat]))
    .catch(() => {
      note('The drive could not be started.');
    })
    .finally(() => {
      traveling = false;
    });
  return true;
}
