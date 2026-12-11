import type { MapCamera } from '@local-hosting/waystone/core/camera';

/** String attrs for `ws-map` first paint (custom-element attributes are strings). */
export type WsMapBootstrapCameraAttrs = {
  lat: string;
  lng: string;
  zoom: string;
  pitch: string;
  bearing: string;
};

/** Map a camera onto ws-map bootstrap attributes. */
export function mapCameraToWsBootstrapAttrs(camera: MapCamera): WsMapBootstrapCameraAttrs {
  return {
    lat: String(camera.center[1]),
    lng: String(camera.center[0]),
    zoom: String(camera.zoom),
    pitch: String(camera.pitch),
    bearing: String(camera.bearing),
  };
}
