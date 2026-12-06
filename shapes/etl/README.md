# etl

Shape ETL for **`@waystonehq/waystone-shapes`** — ingest geographic sources and export GeoJSON shapes to `data/publish/` for the CDN.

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

- External feed locker publish → [`pipelines/waystone-feeds`](../../pipelines/waystone-feeds)
- ACS / migration / weather attribute layers → waystone-feeds
- Crosswalk indexes are CDN assets, not application-specific locker records

See root [`README.md`](../README.md) for deploy, Waystone auth, and package exports.
