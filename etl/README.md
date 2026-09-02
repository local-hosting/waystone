# etl

Shape ETL for **`@doppler-group/fieldwise-shapes`** — ingest geographic sources and export GeoJSON shapes to `data/publish/` for the CDN.

## Layout

```text
etl/
  adapters/     census, nielsen, canada source adapters
  layers/       county, state, city, zip, market, cell, province writers
  core/         publish, deploy, crosswalk, view
  src/          compiles, registry, CLI
  tool/         serve-local, vercel, githooks, verify scripts
  test/         vitest suites
```

## Commands (from repo root)

```bash
yarn dist                  # export shapes → data/publish/
yarn dev                   # live viewer watch + CDN server (app/edge reload)
yarn stage                 # static publish preview (production parity)
yarn build:view            # rebundle /_view/shape.js only
yarn shapes graph          # registry dependency graph
yarn check:layout          # root directory policy
yarn test:unit             # unit tests
```

## Boundaries

This repo owns **shapes + US geo index** on the CDN (`yarn dist` → `data/publish/us/indexes/…`).

- Trustbase locker publish → [`pipelines/fieldwise-feeds`](../../pipelines/fieldwise-feeds)
- ACS / migration / weather attribute layers → fieldwise-feeds
- Crosswalk indexes are CDN assets, not Trustbase lockers

See root [`README.md`](../README.md) for deploy, Geokit auth, and package exports.
