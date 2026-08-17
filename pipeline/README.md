## History

This workspace **is** `@doppler-group/geo` (formerly the standalone [geo-pipeline](https://github.com/doppler-group/geo-pipeline) repo). ETL and CDN export live here; the Vercel host is the parent `services/globe-static/` package.

# pipeline

**Corio** platform geo ETL — **10 numbered steps** at repo root.

## Layout

```text
adapters/           ingest sources — each adapter owns data + staging + API
  census/
    paths.ts        censusAdapterPaths (data, staging, build, deliver)
    data/             clean JSON (gitignored)
    staging/          raw TIGER zips (gitignored)
    build/            compile output — georef + demographics (gitignored)
    globe-static/    Vercel host — build/ from yarn dist (gitignored)
  nielsen/data/
  fcc/data/ + staging/
src/
  adapters/         getAdapterPaths(), shared adapter types
  stacks/           compile handlers (georef-conus, demographics-conus)
  cdn/              Globe CDN export + Vercel deploy
  publish/          Trustbase locker deliver (steps 8–10)
  pipeline/         orchestration + CLI
build/              optional legacy compile (platform-geo, pack; gitignored)
locker-stacks/      Trustbase manifests (georef + demographics only)
```

## Deliver surfaces

| Surface | What | Command |
| --- | --- | --- |
| **Globe CDN** | County shapes, states index, DMA regions, browse UI | `yarn build:globe` / `yarn publish` |
| **Trustbase lockers** | Crosswalks, catalogs, `census-{dma}` demographics | `yarn lockers` / `yarn lockers --push` |

Details: [`DATA-FUNNEL.md`](DATA-FUNNEL.md).
## Internal vs external imports

Pipeline code under `src/export/` imports the co-located host via **relative paths** (`../../../host/…`). Apps outside this repo (fieldwise, geokit) should use **`@doppler-group/globe-static/*`** portal dependencies — not duplicated relative paths.

## Globe CDN layering

Consumers (e.g. fieldwise) should stay thin — env origin + call the client. Do not embed URL paths or fetch logic in apps.

| Layer | Package export | Role |
| --- | --- | --- |
| **App** (fieldwise) | — | `FW_GLOBE_CDN_URL` / `GLOBE_CDN_URL` origin → `createGlobeCdnClient` |
| **Paths** | `@doppler-group/globe-static/paths` | URL schema + `createGlobeCdnClient` (browser-safe, no fetch) |
| **Client** | `@doppler-group/globe-static/client` | Fetch CDN geo artifacts (deprecated census loaders) |
| **Geokit** | `@doppler-group/geokit/demographics` | H3 index, local zip store, polygon/aggregate |
| **Host** | [globe-static](https://github.com/doppler-group/globe-static) | Static + edge middleware only — **no geokit** |

```typescript
// fieldwise — geo shapes from CDN; ACS demographics from platform lockers
import { createGlobeCdnClient } from '@doppler-group/globe-static/paths';
import { loadGeorefCrosswalkFromCdn } from '@doppler-group/globe-static/client';

const client = createGlobeCdnClient(GLOBE_CDN_URL);
await loadGeorefCrosswalkFromCdn(client);
```

**Deploy reminder:** run `yarn build:globe` (or doppler root `yarn dist`) then `yarn deploy` for geo shapes. Publish platform lockers (`yarn geo lockers --push`) for census attributes.



## Adapter APIs

Talk to adapters — not global path constants:

```typescript
import { censusAdapterPaths, getAdapterPaths } from '@doppler-group/geo/paths';
import { censusAdapter } from './adapters/census/index.js';

censusAdapter.paths.data;           // adapters/census/data
censusAdapter.paths.tiger;          // adapters/census/staging/tiger
censusAdapter.paths.deliverBuild;   // globe-static/dist
getAdapterPaths('fcc').staging;     // adapters/fcc/staging
```

Each adapter implements **clean → stage → build → export**:

```bash
yarn geo adapter clean census          # data/, staging/, build/, deliver/dist/
yarn geo adapter clean fcc             # data/, staging/
yarn geo adapter clean nielsen         # staging/ only (--force for data/)
yarn geo adapter clean all
yarn geo adapter stage census          # TIGER → staging/tiger
yarn geo adapter build census --fetch  # staging → data/ (same as ingest)
yarn geo adapter export nielsen         # dma → adapters/nielsen/deliver/dist/dma/
yarn geo adapter export census          # counties only (or --publish for full globe)
yarn build:globe                    # georef-conus compile → Globe CDN export
yarn publish                    # export + Vercel deploy
```

## Data lifecycle

| Stage | Where |
| --- | --- |
| Raw | `adapters/{id}/staging/` |
| Clean JSON | `adapters/{id}/data/` |
| Compile (census) | `adapters/census/build/` |
| Globe CDN | `globe-static/dist/` |
| Pack manifest | `build/pack/` (locker-oriented artifacts; shapes excluded in edge-local profile) |

```bash
yarn clean              # optional compile stacks (platform-geo, pack)
yarn clean:adapters     # wipe adapters/*/data, staging, census deliver/dist
yarn clean:build        # wipe build/ (platform) + adapters/census/{build,deliver/dist}
yarn clean:all          # adapters + optional stacks + full build/
```

## Stepped runner

```bash
yarn build                      # compile through validate (georef + demographics)
yarn build:globe                # georef-conus compile → globe-static/dist
yarn publish                # export + deploy Vercel globe
yarn download:tiger-zcta          # → adapters/census/staging/tiger (optional)
yarn sync:tiger-zcta              # alias → yarn geo sync tiger-zcta
yarn lockers                    # DMA bundles + catalogs → Trustbase (~/.trustbase)
yarn lockers --push
```

## 10 steps

| # | Command | Output |
| --- | --- | --- |
| 1 | `yarn ingest` | verifies/writes `adapters/*/data/` |
| 2–7 | `yarn build` | `adapters/census/build/{georef,demographics}-conus/` |
| CDN | `yarn publish` | `globe-static/dist/` → Vercel |
| 8–10 | `yarn lockers` | Trustbase publish (DMA + catalogs), announce, pack |

## Doppler imports

```typescript
import { … } from '@doppler-group/geo/lockers';
import { censusAdapterPaths } from '@doppler-group/geo/paths';
```
