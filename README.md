# globe-cdn

**Repo:** [github.com/corio-platforms/globe-cdn](https://github.com/corio-platforms/globe-cdn)


Corio **platform shape CDN** — county GeoJSON, browse UI, edge middleware.


## Layering

This repo is the **static host only** — no geokit, no demographics logic.

| Layer | Where |
| --- | --- |
| fieldwise | env origin + `@corio-platforms/geo/cdn/client` |
| geo `cdn/paths` | URL schema + `createGlobeCdnClient` |
| geo `cdn/client` | fetch indexes + zip atoms, wire geokit |
| geokit | H3 index, local zip store, polygon/aggregate |
| **globe-cdn (here)** | `build/` static artifacts + edge middleware |

**Before fieldwise can use CDN demographics (no locker fallback):** export and deploy so `/us/indexes/*` exists on production:

```bash
cd ../packages/pipeline && yarn cdn   # or corio root: yarn cdn:export
cd ../apps/globe-cdn && yarn deploy
```

## Build output

Static files land in `build/` (gitignored). Generate from pipeline:

```bash
cd ../../packages/pipeline
yarn cdn
```

Or from corio root: `yarn cdn:export`

## Deploy

```bash
yarn deploy          # vercel --prod --archive=tgz
yarn deploy:preview  # vercel --archive=tgz
```

Requires [Vercel CLI](https://vercel.com/docs/cli) and `vercel login`. Project link lives in `.vercel/` (Corio team: `corio/globe`).

**Production:** [https://cdn-corio.vercel.app](https://cdn-corio.vercel.app)

Large exports (>15k static files) need `--archive=tgz`; it is included in the scripts above.

## Map preview (MapTiler)

County shape pages (`/_view/shape.html?src=/us/counties/{fips}`) load MapTiler tiles in the browser.

### Vercel

Set **`MAPTILER_KEY`** on the globe project (production and preview). Edge middleware serves it at `/_view/config.json` — do not bake the key into `build/`.

```bash
cd apps/globe-cdn
printf '%s' "$MAPTILER_KEY" | vercel env add MAPTILER_KEY production --yes
printf '%s' "$MAPTILER_KEY" | vercel env add MAPTILER_KEY preview --yes
```

Redeploy after adding or changing the variable.

### MapTiler Cloud allowlist

If the key is referrer-restricted, add every host that serves the shape viewer:

- [x] `https://cdn-corio.vercel.app`
- [ ] `https://*.vercel.app` (preview deployments), or each preview URL you use
- [ ] Any custom domain (e.g. `https://globe.corio.fm`)

Verify anytime: `yarn --cwd packages/pipeline geo cdn maptiler` (checks server + referrer allowlist).

MapTiler uses the browser **Referer** automatically — no custom user header is required. Server-side checks without Referer may return 403 even when the in-browser map works.

Optional: use a **globe-only** MapTiler key with the allowlist above instead of sharing fieldwise’s key.

## Layout

| Path | Role |
| --- | --- |
| `build/` | Static CDN artifacts (from pipeline) |
| `_generated/edge/` | Edge middleware routing (committed snapshot — refresh via `yarn cdn` in packages/pipeline; do not edit by hand) |
| `middleware.ts` | Edge rewrites + shape preview |
| `vercel.json` | Headers, output directory |

Pipeline owns export logic (`packages/pipeline/src/cdn/`). This app only hosts.
