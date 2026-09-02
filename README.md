# fieldwise-shapes

**FW shapes CDN** — GeoJSON shapes, URL paths, edge routing, Vercel deploy.

## Layout

```text
app/            layers, core, edge middleware, types, map
etl/            adapters, layers, core publish — writes CDN tree
data/           gitignored ingest + compile workspace
data/publish/   gitignored CDN output (Vercel prebuilt deploy)
```

**Platform lockers** (demographics, migration, weather) live in [`pipelines/fieldwise-feeds`](../../pipelines/fieldwise-feeds) — not here.

## Commands

```bash
yarn install          # needs GitHub Packages auth for @geokit-group/geokit (see etl/deps/geokit.ref)
yarn dist             # export shapes → data/publish/
yarn deploy           # Vercel production (prebuilt)
yarn shapes graph     # registry dependency graph
```

## Package exports

`@doppler-group/fieldwise-shapes` exports host + pipeline surfaces:

- `./paths`, `./client`, `./core`, `./layers`, `./edge`, `./types`, `./map`
- `./h3-resolution`, `./geohash-resolution`, `./build`, `./build/paths`

No demographics. No `@doppler-group/geo`.


Crosswalk indexes export to `/us/indexes/zip-h3-index.json` and `/us/indexes/crosswalks-group/geokit.json` during `yarn build`.
## Data boundaries

- **US crosswalk** (`us-crosswalk`) + **H3 index** (`h3-index`) ship on CDN (`yarn dist` → `data/publish/us/indexes/…`).
- Crosswalks are never Trustbase lockers.


## Geokit (GitHub Packages)

`@geokit-group/geokit` installs from `https://npm.pkg.github.com` (see `.npmrc`, `etl/deps/geokit.versions.json`).

Local auth (one-time):

```bash
npm login --scope=@geokit --registry=https://npm.pkg.github.com
# or append to ~/.npmrc: //npm.pkg.github.com/:_authToken=YOUR_GITHUB_PAT
```

**First-time / version bump:** publish from `doppler-group/geokit` at the versions in `etl/deps/geokit.versions.json`, then `yarn sync:geokit`.

Vercel: set `NODE_AUTH_TOKEN` (PAT with `read:packages`) on project `fieldwise-shapes-hz3f`.

## Deploy (Vercel)

Shapes are **pre-built** (`yarn dist` → `data/publish/`). Git does not contain `dist/` or `data/`.

```bash
yarn dist              # build publish tree
yarn publish           # verify + vercel prebuilt production deploy
# or: yarn sync:dist && yarn deploy
```

### Branches (CI)

| Branch | Role | Vercel |
| --- | --- | --- |
| `dev` | development | preview |
| `main` | staging | preview (active branch in Vercel) |
| `prod` | production | `--prod` (GitHub `Production` environment gate) |

`main` is enabled in Vercel (`git.deploymentEnabled.main`) for staging branch tracking. **`dist/` is gitignored**, so the real deploy is still CI prebuilt (`deploy-shapes.yml` on push to `dev`, `main`, or `prod`). Vercel Git builds on `main` are skipped by `etl/tool/vercel/should-build.sh` when `dist/` is absent.

**Vercel project:** `fieldwise-shapes-hz3f`. Set **Production Branch** to `prod` in Vercel → Settings → Git.

**GitHub secrets:** `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are set; add `VERCEL_TOKEN` from https://vercel.com/account/tokens

```bash
yarn hooks:install   # pre-push verifies publish when CDN code changes
yarn verify:dist     # check publish tree before deploy
```

## Legacy URL compat

`FW_SHAPES_LEGACY_COMPAT` (default on) gates `/markets/dma-group/geokit*` and `/cell/layers-group/geokit*` backwards compat for mapto.link. Future removal: [docs/legacy-compat-removal.md](docs/legacy-compat-removal.md).
