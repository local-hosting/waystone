# fieldwise-shapes

**Globe CDN host** — GeoJSON shapes, URL paths, edge routing, Vercel deploy.

## Layout

```text
host/           CDN paths, client, edge middleware, types
pipeline/       @doppler-group/fieldwise-shapes-build — ingest TIGER/Nielsen/Canada → dist/
dist/           built GeoJSON + indexes (gitignored output)
```

**Platform lockers** (demographics, migration, weather) live in [`pipelines/fieldwise-feeds`](../../pipelines/fieldwise-feeds) — not here.

## Commands

```bash
yarn install          # workspace: pipeline/
yarn build            # export shapes → dist/
yarn deploy           # Vercel production
yarn ingest:us:zcta   # download + stage TIGER ZCTA
```

## Package exports

`@doppler-group/fieldwise-shapes` exports only `host/` surfaces:

- `./paths`, `./client`, `./edge`, `./types`, `./map`

No lockers. No demographics. No `@doppler-group/geo`.


Crosswalk indexes export to `/us/indexes/zip-h3-index.json` and `/us/indexes/crosswalks/*.json` during `yarn build`.
## Data boundaries

- **Shapes + US geo index** (`us-geo-index`) ship on CDN (`yarn build` → `dist/us/indexes/…`).
- Crosswalks are never Trustbase lockers.
