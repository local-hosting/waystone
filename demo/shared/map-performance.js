const MAX_EVENTS = 250;

function round(value) {
  return Math.round(value * 100) / 100;
}

function roundMs(value) {
  return typeof value === 'number' ? Math.round(value) : value;
}

function roundMillisecondFields(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(roundMillisecondFields);
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      typeof item === 'number' && (
        key === 'ms'
        || key === 'duration'
        || key.endsWith('Ms')
        || key.endsWith('Time')
      )
        ? roundMs(item)
        : roundMillisecondFields(item),
    ]),
  );
}

function cameraSummary(map) {
  if (!map) return null;
  try {
    const center = map.getCenter?.();
    return {
      center: center ? [round(center.lng), round(center.lat)] : null,
      zoom: typeof map.getZoom === 'function' ? round(map.getZoom()) : null,
      pitch: typeof map.getPitch === 'function' ? round(map.getPitch()) : null,
      bearing: typeof map.getBearing === 'function' ? round(map.getBearing()) : null,
    };
  } catch {
    return null;
  }
}

export function createMapPerformanceLogger({ mapElement, log }) {
  const startedAt = performance.now();
  const events = [];
  const counts = new Map();
  let moveStartAt = null;
  let moveCount = 0;
  let slowestMoveMs = 0;
  let resourceCount = 0;
  let resourceBytes = 0;
  let slowestResourceMs = 0;
  let resourceObserver = null;
  let detachDrawProfiler = null;
  let liveMap = null;
  let liveMapHandlers = [];
  let mapElementHandlers = [];

  function logEvent(type, detail) {
    const entry = roundMillisecondFields({
      type,
      elapsedMs: roundMs(performance.now() - startedAt),
      ...detail,
    });
    log.log(`Map event: ${type}`, entry);
  }

  function record(type, detail = {}) {
    const elapsedMs = roundMs(performance.now() - startedAt);
    const entry = { type, elapsedMs, ...detail };
    events.push(entry);
    if (events.length > MAX_EVENTS) events.shift();
    counts.set(type, (counts.get(type) ?? 0) + 1);
    if (type !== 'resource') logEvent(type, detail);
  }

  function attachMapElementEvent(type) {
    const handler = (event) => {
      const detail = event.detail ?? {};
      if (type === 'ws-map-ready') {
        const map = typeof mapElement.getMap === 'function' ? mapElement.getMap() : detail.map ?? null;
        attachLiveMap(map);
      }
      record(type, {
        success: detail.success,
        provider: detail.provider,
        previousProvider: detail.previousProvider,
        error: detail.error?.message,
        camera: cameraSummary(detail.map ?? liveMap),
      });
    };
    mapElement.addEventListener(type, handler);
    mapElementHandlers.push({ type, handler });
  }

  function attachLiveMap(map) {
    if (!map || map === liveMap) return;
    detachLiveMap();
    liveMap = map;

    const handlers = [
      ['load', () => record('map.load', { camera: cameraSummary(liveMap) })],
      ['idle', () => record('map.idle', { camera: cameraSummary(liveMap) })],
      ['movestart', () => {
        moveStartAt = performance.now();
        moveCount += 1;
        record('map.movestart', { camera: cameraSummary(liveMap) });
      }],
      ['moveend', () => {
        const ms = moveStartAt === null ? null : roundMs(performance.now() - moveStartAt);
        moveStartAt = null;
        if (ms !== null) slowestMoveMs = Math.max(slowestMoveMs, ms);
        record('map.moveend', { durationMs: ms, camera: cameraSummary(liveMap) });
      }],
      ['zoomstart', () => record('map.zoomstart', { camera: cameraSummary(liveMap) })],
      ['zoomend', () => record('map.zoomend', { camera: cameraSummary(liveMap) })],
      ['dragstart', () => record('map.dragstart', { camera: cameraSummary(liveMap) })],
      ['dragend', () => record('map.dragend', { camera: cameraSummary(liveMap) })],
      ['error', (event) => record('map.error', { message: event?.error?.message ?? String(event?.error ?? 'unknown') })],
    ];

    for (const [type, handler] of handlers) {
      liveMap.on?.(type, handler);
      liveMapHandlers.push({ map: liveMap, type, handler });
    }

    void import('../../src/ui/debug/layer-draw-profiler.ts').then(({ attachLayerDrawProfiler }) => {
      if (liveMap !== map) return;
      detachDrawProfiler = attachLayerDrawProfiler(map, {
        enabled: true,
        verbose: true,
        onDraw(detail) {
          if (detail.ms >= 5) {
            log.log('Slow map draw', roundMillisecondFields(detail));
          }
        },
        onSlowFrame(detail) {
          log.warn('Slow map frame', roundMillisecondFields(detail));
        },
        onIdleSummary(detail) {
          log.log('Map idle summary', roundMillisecondFields({
            ...detail,
            resourceCount,
            resourceBytes,
            slowestResourceMs,
          }));
        },
      });
    }).catch((error) => {
      log.warn('Map draw profiler unavailable', { error: error instanceof Error ? error.message : String(error) });
    });
  }

  function detachLiveMap() {
    detachDrawProfiler?.();
    detachDrawProfiler = null;
    for (const binding of liveMapHandlers) {
      binding.map.off?.(binding.type, binding.handler);
    }
    liveMapHandlers = [];
    liveMap = null;
  }

  attachMapElementEvent('ws-map-ready');
  attachMapElementEvent('ws-map-style-load');
  attachMapElementEvent('ws-map-moveend');
  attachMapElementEvent('ws-map-failed');
  attachMapElementEvent('ws-map-stuck');
  attachMapElementEvent('ws-map-provider-change');
  attachMapElementEvent('ws-theme-change');
  attachMapElementEvent('ws-map-freeze');
  attachMapElementEvent('ws-map-unfreeze');

  if (typeof PerformanceObserver !== 'undefined') {
    resourceObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const durationMs = roundMs(entry.duration);
        const transferSize = entry.transferSize ?? null;
        const isMapResource =
          /(\/styles?\/|\/sprites\/|\/fonts\/|\/tiles?|\.pbf(?:\?|$)|\.mvt(?:\?|$)|pmtiles|mapbox|maptiler|openfreemap)/i
            .test(entry.name)
          && !entry.name.includes('/node_modules/')
          && !entry.name.includes('/@fs/');
        if (!isMapResource || durationMs < 0) continue;

        resourceCount += 1;
        if (typeof transferSize === 'number') resourceBytes += transferSize;
        slowestResourceMs = Math.max(slowestResourceMs, durationMs);
        record('resource', {
          name: entry.name,
          durationMs,
          transferSize,
          initiatorType: entry.initiatorType ?? null,
        });
      }
    });
    try {
      resourceObserver.observe({ type: 'resource', buffered: true });
    } catch {
      resourceObserver = null;
    }
  }

  window.__waystoneDemoPerformance = {
    snapshot() {
      return {
        elapsedMs: roundMs(performance.now() - startedAt),
        eventCount: events.length,
        counts: Object.fromEntries(counts),
        moveCount,
        slowestMoveMs: roundMs(slowestMoveMs),
        resourceCount,
        resourceBytes,
        slowestResourceMs: roundMs(slowestResourceMs),
        events: [...events],
      };
    },
    clear() {
      events.length = 0;
      counts.clear();
      moveCount = 0;
      slowestMoveMs = 0;
      resourceCount = 0;
      resourceBytes = 0;
      slowestResourceMs = 0;
      moveStartAt = null;
    },
  };

  record('performance.session-start');

  return {
    record,
    getLiveMap: () => liveMap,
    measureProviderSwitch(name, operation) {
      const start = performance.now();
      record('provider.switch-start', { provider: name });
      return Promise.resolve(operation()).then(
        (result) => {
          record('provider.switch-end', {
            provider: name,
            durationMs: roundMs(performance.now() - start),
            success: result !== false,
          });
          return result;
        },
        (error) => {
          record('provider.switch-end', {
            provider: name,
            durationMs: roundMs(performance.now() - start),
            success: false,
            error: error instanceof Error ? error.message : String(error),
          });
          throw error;
        },
      );
    },
    detach() {
      detachLiveMap();
      resourceObserver?.disconnect();
      for (const binding of mapElementHandlers) {
        mapElement.removeEventListener(binding.type, binding.handler);
      }
      mapElementHandlers = [];
      delete window.__waystoneDemoPerformance;
    },
  };
}
