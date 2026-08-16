# @doppler-group/globe-static

Globe CDN — Vercel host, URL paths, edge routing, and types in one repo.

| Path | Role |
| --- | --- |
| `src/` | `@doppler-group/globe-static/paths`, `/edge`, `/types`, `/client` |
| `pipeline/` | `@doppler-group/geo` — ETL; writes static assets via `pipeline/src/export/` |
| `build/` | Static export from pipeline (`yarn export`) |
| `middleware.ts` | Vercel edge (imports `./src/edge`) |

Former host-only repo: [globe-cdn](https://github.com/doppler-group/globe-cdn) (archived).

## Commands

```bash
yarn export          # pipeline → build/
yarn export:markets  # DMA markets only
yarn deploy          # Vercel prod
yarn dev             # vercel dev (local static + middleware)
```

Production: [mapto.link](https://mapto.link)

## DMA auth

1. Generate a shared secret: `openssl rand -base64 32`
2. Set `GLOBE_CDN_JWT_SECRET` on the **CDN Vercel project** (`mapto.link`)
3. Set the **same** `GLOBE_CDN_JWT_SECRET` on Fieldwise and Vortex (token minting)
4. Redeploy CDN — unauthenticated `/markets/dma/**` requests return **401**

Local static CDN: `GLOBE_CDN_DMA_AUTH=0` disables the gate.

**Tenant lockers** — do not put the signing secret on account lockers.

| Locker key | Contents |
| --- | --- |
| `entitlements.packages.v1` | `packages.dma.enabled` — billing truth |
| `entitlements.cdn.v1` | `layers.dma.enabled` + optional `accessToken` `{ jwt, exp }` |

Fieldwise mints a short-lived JWT (15m) and persists `accessToken` on the locker after entitlement checks.

**CORS:** `vercel.json` sets `Access-Control-Allow-Origin: *`. Edge middleware must answer DMA `OPTIONS` with **204** before JWT auth — otherwise browsers report a CORS failure.
