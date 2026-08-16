# @doppler-group/globe-static

Globe CDN — Vercel host, URL paths, edge routing, and types in one repo.

| Path | Role |
| --- | --- |
| `src/` | `@doppler-group/globe-static/paths`, `/edge`, `/types`, `/client` |
| `build/` | Static export from pipeline (`yarn export`) |
| `middleware.ts` | Vercel edge (uses `_generated/edge`) |

Former host-only repo: [globe-cdn](https://github.com/doppler-group/globe-cdn) (archived).

## Commands

```bash
yarn export          # pipeline → build/
yarn export:markets  # DMA markets only
yarn deploy          # Vercel prod
```

Production: [mapto.link](https://mapto.link)
