# Data funnel — H3 r5 sync + two deliver surfaces

Platform sync, lockers, and Vortex pairing use **H3 resolution 5**. Ingest stays source-native; compile **crosswalks → shards → publishes** onto that cell grid.

**Public shapes** (counties, states index, browse UI) go to the **Globe CDN** (`yarn cdn`). **Lockers** hold crosswalks, catalogs, and per-cell demographics — not GeoJSON shapes.

## CDN vs lockers

| Artifact | Surface | Command / path |
| --- | --- | --- |
| County shapes (+ per-FIPS shards) | CDN | `yarn cdn` → `adapters/census/deliver/build/us/county/` |
| States index, ZIP catalog, browse/shape UI | CDN | same |
| Nielsen DMA shapes (optional) | CDN | `exportGlobeCdn({ includeMarkets: true })` |
| `georef.catalog.v1` | Locker (`geo-catalog`) | `yarn lockers` |
| Global crosswalks | Locker (`geo-crosswalks`) | same |
| `census.catalog.v1` | Locker (`census-catalog`) | same |
| Per-cell ACS (`census.zips`) | Locker (`census-{cellId}`) — legacy opt-in | `--cells` |
| **DMA ACS bundles (`census.dma.v1`)** | Locker (`census-{dma-slug}`) | same (default) |
| Vortex pairing | Announce | `yarn geo lockers announce` |

## Funnel

```text
adapters/*/data                 compile                         deliver
───────────────                 ───────                         ───────

census/zip-h3-index.json  ──┐
census/zips.json            ├──► crosswalk (zip↔h3-r5)  ──► geo-crosswalks locker
  one row per ZIP (ACS)     │         │                         census-{dma} lockers (default)
                            │         │                         census-{cell} (legacy --cells)
                            │         └── georef catalog        Vortex place = H3 r5
census/counties/            ├──► derive (shapes copy)    ──► CDN only (yarn cdn)
nielsen/{dma}.json          │         dma crosswalks      ──► lockers (metadata)
fcc/… by ZIP  ──► shard (DMA rollup)  ──► coverage-{dma} lockers
                            ┘

staging/tiger/*.zip  ──► adapters/census/data/zcta|tract/all.json   (optional — deprecated platform-geo only)
```

## Ingest (by deliver target)

| Path / flag | Lockers | CDN |
| --- | --- | --- |
| `census/zip-h3-index.json` | required (`geo-crosswalks`) | — |
| `census/zips.json` (`--zips`) | required (`census-{dma}`) | — (ACS not on CDN) |
| ZCTA shapes (`tiger-zcta`) | — | required (`/us/zip/{zip}` geo only) |
| `census/counties/` | required (crosswalks + derive) | required |
| `nielsen/*` | optional (DMA crosswalks) | optional (DMA shapes) |
| `fcc/*` | `coverage-{dma}` (after `yarn build coverage`) | — |
| TIGER `--tiger` (ZCTA/tract) | — | — (legacy `platform-geo` stack only) |

## Commands

### Lockers only (Doppler / Vortex sync)

```bash
yarn ingest census --fetch -- --zips
yarn build
yarn lockers                    # local write
yarn lockers --push             # Rally gateway
```

### CDN only (public globe)

```bash
yarn build
yarn cdn                        # adapters/census/deliver/build
yarn cdn:publish                # export + Vercel
```

### Full platform refresh

```bash
yarn pipeline 10 --fetch --push   # compile + lockers + pack
yarn cdn:publish                  # public shapes (separate deploy)
```

Legacy `platform-geo` / `platform-h3` compile stacks are **deprecated** — they built local locker-shaped GeoJSON that was never wired to Trustbase publish. Use CDN for shapes.
