import type { MapCamera } from '../camera';
import type { MapLayerDocument } from '../map-runtime';
import type { MapReplayFrame, MapReplaySessionInput } from '../../types/replay';
import { cloneMapCamera, cloneMapSelection } from '../map-session/ports/map-persist-port';

export function isMapReplaySessionInput(
  input: MapReplayFrame | MapReplaySessionInput,
): input is MapReplaySessionInput {
  return 'hoverId' in input && 'mapId' in input;
}

export function frameFromMapSessionState(
  state: MapReplaySessionInput,
  at: number,
): MapReplayFrame {
  assertReplayTime(at);
  const layers: Record<string, MapLayerDocument> = {};
  for (const [id, layer] of Object.entries(state.layers)) {
    layers[id] = cloneReplayValue(layer);
  }
  return {
    at,
    camera: cameraAt(cloneMapCamera(state.camera), at),
    viewport: state.viewport ? { ...state.viewport } : null,
    selection: cloneMapSelection(state.selection),
    layers,
    theme: state.theme,
  };
}

export function cloneMapReplayFrame(frame: MapReplayFrame): MapReplayFrame {
  return cloneReplayValue(frame);
}

export function sameMapReplayContent(a: MapReplayFrame, b: MapReplayFrame): boolean {
  return mapReplayContentKey(a) === mapReplayContentKey(b);
}

export function assertReplayTime(at: number): void {
  if (!Number.isFinite(at)) throw new Error('Replay time must be a finite number');
}

function cameraAt(camera: MapCamera, at: number): MapCamera {
  return { ...camera, at };
}

function mapReplayContentKey(frame: MapReplayFrame): string {
  return JSON.stringify({
    camera: {
      center: frame.camera.center,
      zoom: frame.camera.zoom,
      pitch: frame.camera.pitch,
      bearing: frame.camera.bearing,
    },
    viewport: frame.viewport,
    selection: frame.selection,
    layers: frame.layers,
    theme: frame.theme,
  });
}

function cloneReplayValue<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
}
