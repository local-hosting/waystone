# Legacy CDN compat removal (future)

Backwards-compatible URLs for the pre-`country/` mapto.link layout are gated by **`FW_SHAPES_LEGACY_COMPAT`** (default **on**). Code and dist output tagged **`@legacy-compat`** can be removed once clients no longer depend on legacy paths.

## What the flag covers

| Legacy URL | Canonical target | Notes |
|------------|------------------|-------|
| `/markets/dma/**` | `/country/us/dma/**` | Edge rewrite + DMA JWT auth |
| `/markets/dma.json` | `/country/us/dma/index.json` | Catalog alias |
| `/markets`, `/markets/dma` | `…/index.json` | Extensionless browse |
| `/cell.json` | `/h3/index.json` | Catalog alias |
| `/cell/layers`, `/cell/layers/index.json` | On-disk legacy catalog | **Not** mapped to `/h3/layers` |
| `/cell/{cellId}.json` | `/h3/r{N}/{cellId}.json` | Storage resolution in edge |

Dist assets written when compat is on:

- `dist/markets/index.json` — browse hub with `basePath: /markets/dma`
- `dist/cell/layers/index.json` — `urlPattern: /cell/{cellId}.json`

## Not behind this flag (separate cleanup)

These rewrites stay in `host/edge/edge-routes.ts` until a broader URL migration:

- `/us/**` → `/country/us/**`
- `/cell/**` (crosswalk) → `/h3/**` (except `/cell/layers/**`)
- `/geohash/**` → `/gh/**`

## Preconditions

Before turning the flag off or deleting code:

- [ ] **fieldwise-app** uses canonical paths (`/country/us/dma/**`, `/h3/**`, `/cell/layers` only if still needed)
  - `apps/web/api/dma/bundle.ts` — `/markets/dma.json`, `/markets/dma/{slug}.json`
  - `apps/web/app/services/platform-geo-cdn.ts`, `types/dma-markets.ts` — `/markets/dma/index.json`
  - `apps/web/app/services/cdn-dma-layer.ts` — `/cell/layers/index.json`
  - `lib/globe/paths.ts` — DMA `basePath` (if still `markets/dma`)
  - MCP / tests referencing `/markets/dma/**`
- [ ] No production traffic to `/markets/dma/**` or legacy `cell/layers` catalog (check Vercel logs on `mapto.link`)
- [ ] Staging deploy with `FW_SHAPES_LEGACY_COMPAT=0` passes smoke tests

## Rollout (disable compat)

1. Set **`FW_SHAPES_LEGACY_COMPAT=0`** on globe-static (Vercel project for `mapto.link`).
2. Run **`yarn dist`** and deploy — dist will omit `markets/` and `cell/layers/` legacy catalogs.
3. Monitor 401/404 on `/markets/dma/**` and `/cell/layers/index.json`.
4. When stable, proceed to code removal.

## Code removal checklist

Grep the repo for **`@legacy-compat`** and **`FW_SHAPES_LEGACY_COMPAT`**, then:

### Delete whole files

- `host/edge/legacy-compat.ts`
- `host/types/legacy-compat.ts`
- `pipeline/src/export/write-legacy-compat-assets.ts`
- `pipeline/tests/unit/export/legacy-compat.test.ts`
- This doc (`docs/legacy-compat-removal.md`)

### Strip integrations

- `host/edge/edge-routes.ts` — legacy markets scoped path, compat catalog aliases/index paths, `buildShapesCdnEdgeRoutes` `legacyCompat` param
- `host/edge/dma-auth.ts` — `/markets/dma/**` protection and legacy slug regex
- `host/edge/shape-routes.ts` — `resolveLegacyMarketsDmaPath` in canonical resolution (keep tier shard storage for `/h3/{shortId}` if still needed)
- `host/edge/index.ts` — legacy-compat exports
- `pipeline/src/export/export-globe.ts` — `writeLegacyCompatDistAssets` call

### Keep (unless doing full URL migration)

- `isLegacyCellLayersDistPath` behavior in `resolveLegacyCellPath` — or delete if `/cell/layers` tree is gone from dist and no clients request it

### Tests

- Remove `legacy-compat.test.ts`
- Revert `edge-routes.test.ts` expectations for `/markets/dma/regions` if compat removed
- Run `yarn vitest run pipeline/tests/unit`

### Env / deploy

- Remove **`FW_SHAPES_LEGACY_COMPAT`** from Vercel env
- Optional: change `isShapesCdnLegacyCompatEnabled` default to `false` before deleting the helper (one release buffer)

## Quick grep

```bash
rg '@legacy-compat|FW_SHAPES_LEGACY_COMPAT|legacy-compat' --glob '!node_modules'
```
