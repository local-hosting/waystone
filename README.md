# @corio-platforms/globe-static

Globe CDN — Vercel host, URL paths, edge routing, and types in one repo.

| Path | Role |
| --- | --- |
| `src/` | `@corio-platforms/globe-static/paths`, `/edge`, `/types`, `/client` |
| `build/` | Static export from pipeline (`yarn export`) |
| `middleware.ts` | Vercel edge (uses `_generated/edge`) |

Former host-only repo: [globe-cdn](https://github.com/corio-platforms/globe-cdn) (archived).

## Commands

```bash
yarn export          # pipeline → build/
yarn export:markets  # DMA markets only
yarn deploy          # Vercel prod
```

Production: [mapto.link](https://mapto.link)
