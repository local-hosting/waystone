# fieldwise-shapes

**Globe CDN host** — GeoJSON shapes, URL paths, edge routing, Vercel deploy.

## Layout

```text
host/           CDN paths, client, edge middleware, types
pipeline/    ingest TIGER/Nielsen/Canada → publish tree
dist/           built GeoJSON + indexes (gitignored output)
```

**Platform lockers** (demographics, migration, weather) live in [`pipelines/fieldwise-feeds`](../../pipelines/fieldwise-feeds) — not here.

## Commands

```bash
yarn install
yarn build            # export shapes → dist/
yarn deploy           # Vercel production
yarn ingest:us:zcta   # download + stage TIGER ZCTA
```

## Package exports

`@doppler-group/fieldwise-shapes` exports host + pipeline surfaces:

- `./paths`, `./client`, `./edge`, `./types`, `./map`
- `./h3-resolution`, `./geohash-resolution`, `./build`, `./build/paths` No demographics. No `@doppler-group/geo`.


Crosswalk indexes export to `/us/indexes/zip-h3-index.json` and `/us/indexes/crosswalks/*.json` during `yarn build`.
## Data boundaries

- **Shapes + US geo index** (`us-geo-index`) ship on CDN (`yarn build` → `dist/us/indexes/…`).
- Crosswalks are never Trustbase lockers.

## Deploy (Vercel)

Shapes are **pre-built** (`yarn dist` → `~/.fieldwise/shapes/publish`). Git does not contain `dist/`.

```bash
yarn dist          # build publish tree
yarn publish       # dist + sync:dist + verify + vercel --prod
# or: yarn sync:dist && yarn deploy
```

Pushes to **`main` do not auto-deploy** (`git.deploymentEnabled.main: false`). Preview branches/PRs still deploy. Production CDN updates only via `yarn publish`.

```bash
yarn hooks:install   # pre-push verifies publish when CDN code changes
yarn verify:dist     # check publish tree before deploy
```

## Legacy URL compat

`FW_SHAPES_LEGACY_COMPAT` (default on) gates `/markets/dma/**` and `/cell/layers/**` backwards compat for mapto.link. Future removal: [docs/legacy-compat-removal.md](docs/legacy-compat-removal.md).
