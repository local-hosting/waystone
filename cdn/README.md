# waystone-cdn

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

From the Waystone repository root:

```bash
yarn install                            # install workspace dependencies
yarn workspace @local-hosting/waystone-cdn serve:stage  # local CDN on port 3333
yarn workspace @local-hosting/waystone-cdn dev          # local CDN with viewer watch
yarn workspace @local-hosting/waystone-cdn dist         # export shapes → cdn/data/publish/
yarn workspace @local-hosting/waystone-cdn graph        # registry dependency graph
```

The local server exposes `/health`. Set `CDN_DEV_PORT` to change the port.
Existing `WAYSTONE_SHAPES_*` environment variables and `shapes` commands remain
supported for compatibility.

The map viewer needs a MapTiler key. Set `MAPTILER_KEY` in the server's
environment or add `MAPTILER_KEY=your_key` to the Waystone root `.env` file.
The local server refuses to start without a key in the environment, `.env`, or
the generated `data/publish/_view/config.json`.

## Package exports

`@local-hosting/waystone-cdn` exports host + pipeline surfaces:

- `./paths`, `./client`, `./core`, `./layers`, `./edge`, `./types`, `./map`
- `./h3-resolution`, `./geohash-resolution`, `./build`, `./build/paths`

No account-specific demographics or application-owned data.


Crosswalk indexes export to `/us/indexes/zip-h3-index.json` and `/us/indexes/crosswalks-group/waystone.json` during `yarn build`.
## Data boundaries

- **US crosswalk** (`us-crosswalk`) + **H3 index** (`h3-index`) ship on CDN (`yarn dist` → `data/publish/us/indexes/…`).
- Crosswalk indexes are CDN assets, not application-specific locker records.


## Deployment

The CDN publish tree is generated locally and is not committed to Git. This
workspace does not currently define a deployment command or workflow.

## Legacy URL compat

`WAYSTONE_SHAPES_LEGACY_COMPAT` (default on) gates legacy DMA and cell URL compatibility.
