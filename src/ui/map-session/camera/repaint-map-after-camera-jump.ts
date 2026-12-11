export type RepaintMapAfterCameraJumpTarget = {
  resize?: () => void;
  triggerRepaint?: () => void;
  getBearing?: () => number;
  setBearing?: (bearing: number) => void;
  getPitch?: () => number;
  setPitch?: (pitch: number) => void;
};

/**
 * Force pitch-aligned circle overlays to paint after a camera apply.
 * Tiny epsilon tweaks are optimized away; use a visible pitch/bearing round-trip.
 */
export function repaintMapAfterCameraJump(map: RepaintMapAfterCameraJumpTarget): void {
  map.resize?.();
  map.triggerRepaint?.();
  const bearing = map.getBearing?.();
  const pitch = map.getPitch?.();
  if (typeof bearing === 'number' && map.setBearing) {
    map.setBearing(bearing + 0.05);
    map.setBearing(bearing);
  }
  if (typeof pitch === 'number' && map.setPitch) {
    const bumped = Math.min(85, pitch + 0.05);
    map.setPitch(bumped === pitch ? Math.max(0, pitch - 0.05) : bumped);
    map.setPitch(pitch);
  }
  map.triggerRepaint?.();
}
