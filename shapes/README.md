# waystone-shapes

**Waystone Shape CDN** — reusable GeoJSON shapes, URL paths, edge routing, and publishing.

## Layout

```text
app/            layers, core, edge middleware, types, map
etl/            adapters, layers, core publish — writes CDN tree
data/           gitignored ingest + compile workspace
data/publish/   gitignored CDN output (Vercel prebuilt deploy)
```

Attribute feeds and account-specific demographics live outside this package.

## Commands

```bash
yarn install          # install Waystone shape dependencies
yarn dist             # export shapes → data/publish/
yarn deploy           # Vercel production (prebuilt)
yarn shapes graph     # registry dependency graph
```

## Package exports

`@local-hosting/waystone-shapes` exports host + pipeline surfaces:

- `./paths`, `./client`, `./core`, `./layers`, `./edge`, `./types`, `./map`
- `./h3-resolution`, `./geohash-resolution`, `./build`, `./build/paths`

No account-specific demographics or application-owned data.


Crosswalk indexes export to `/us/indexes/zip-h3-index.json` and `/us/indexes/crosswalks-group/waystone.json` during `yarn build`.
## Data boundaries

- **US crosswalk** (`us-crosswalk`) + **H3 index** (`h3-index`) ship on CDN (`yarn dist` → `data/publish/us/indexes/…`).
- Crosswalk indexes are CDN assets, not application-specific locker records.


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

Configure the Waystone Vercel project, production branch, and deployment credentials in the deployment environment.

```bash
yarn hooks:install   # pre-push verifies publish when CDN code changes
yarn verify:dist     # check publish tree before deploy
```

## Legacy URL compat

`WAYSTONE_SHAPES_LEGACY_COMPAT` (default on) gates legacy DMA and cell URL compatibility.
