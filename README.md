# @doppler-group/globe-static

Globe CDN — Vercel host, URL paths, edge routing, and types.

| Path | Role |
| --- | --- |
| `host/` | `@doppler-group/globe-static` exports — paths, edge, types, client, map |
| `pipeline/` | `@doppler-group/geo` — local ETL only (`yarn export` → `dist/`) |
| `dist/` | Static export served by Vercel |
| `middleware.ts` | Edge routing (imports `./host/edge`) |

**Deploy surface:** Vercel gets `dist/`, `middleware.ts`, and `host/` only — `pipeline/` is in `.vercelignore`.

## Commands

```bash
yarn export          # pipeline → dist/ (local)
yarn export:markets  # DMA markets only
yarn deploy          # Vercel prod (pre-built dist/)
yarn dev             # vercel dev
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

**CORS:** `vercel.json` sets `Access-Control-Allow-Origin: *`. Edge middleware must answer DMA `OPTIONS` with **204** before JWT auth.
