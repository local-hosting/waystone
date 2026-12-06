# turf

Turf.js-backed geometry barrel (`@local-hosting/waystone/core/turf`): containment, measure, conversions, bounds geo, **`getCenter`**, and **`bufferLine` / `bufferPolygon`** (Node-only; Swift has point buffer only).

Point buffers in `@local-hosting/waystone/core/buffer` stay turf-free for Vitest; Tier 1.5 parity fixtures use that implementation.

**Vite / browser:** `turf/deps/` is split per package so canvas (and other ESM consumers) do not load the whole Turf graph. Do not add `@turf/buffer` or `@turf/convex` to those modules — use `buffer-point` / `buffer-turf` (Node) and `hull/convex-hull.ts` instead. See `deps/browser-forbidden.ts`.

See `waystone/docs/parity.md` and `waystone-swift` Tier 1.5 modules.
