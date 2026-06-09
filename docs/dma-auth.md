# Globe CDN DMA auth

## Enable edge protection

1. Generate a shared secret: `openssl rand -base64 32`
2. Set `GLOBE_CDN_JWT_SECRET` on the **CDN Vercel project** (`mapto.link`)
3. Set the **same** `GLOBE_CDN_JWT_SECRET` on Fieldwise and Vortex (token minting)
4. Redeploy CDN — unauthenticated `/markets/dma/**` requests return **401**

Local static CDN: `GLOBE_CDN_DMA_AUTH=0` disables the gate.

## Tenant access (lockers)

**Do not** put the signing secret on account lockers.

| Locker key | Contents |
|------------|----------|
| `entitlements.packages.v1` | `packages.dma.enabled` — billing truth |
| `entitlements.cdn.v1` | `layers.dma.enabled` + optional `accessToken` `{ jwt, exp }` |

Fieldwise mints a short-lived JWT (15m) and persists `accessToken` on the locker after entitlement checks. Clients read the locker and attach `Authorization: Bearer …` to CDN fetches.

## Dev (Fieldwise)

- `GLOBE_CDN_JWT_SECRET` in `apps/fieldwise/.env`
- `FW_CDN_DEV_IDENTITY_TOKEN=1`
- `GET /api/cdn/identity-token` with `x-account-locker-did` mints a token for that tenant
