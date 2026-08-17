# globe-static

**Globe CDN host** — GeoJSON shapes, URL paths, edge routing, Vercel deploy.

## Layout

```text
host/           CDN paths, client, edge middleware, types
pipeline/       @doppler-group/globe-shapes-build — ingest TIGER/Nielsen/Canada → dist/
dist/           built GeoJSON + indexes (gitignored output)
```

**Platform lockers** (demographics, migration, weather) live in [`pipelines/globe-pipeline`](../../pipelines/globe-pipeline) — not here.

## Commands

```bash
yarn install          # workspace: pipeline/
yarn build            # export shapes → dist/
yarn deploy           # Vercel production
yarn ingest:us:zcta   # download + stage TIGER ZCTA
```

## Package exports

`@doppler-group/globe-static` exports only `host/` surfaces:

- `./paths`, `./client`, `./edge`, `./types`, `./map`

No lockers. No demographics. No `@doppler-group/geo`.
