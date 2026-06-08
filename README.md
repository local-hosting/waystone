# @corio-platforms/cdn

Globe CDN — Vercel host, URL paths, edge routing, and types in one repo.

| Path | Role |
| --- | --- |
| `src/` | `@corio-platforms/cdn/paths`, `/edge`, `/types`, `/client` |
| `build/` | Static export from pipeline (`yarn cdn:export`) |
| `middleware.ts` | Vercel edge (uses `_generated/edge`) |

Former host-only repo: [globe-cdn](https://github.com/corio-platforms/globe-cdn) (archived).

## Commands (corio root)

```bash
yarn cdn:export    # pipeline → apps/cdn/build/
yarn cdn:deploy    # Vercel prod
```

Production: [cdn-corio.vercel.app](https://cdn-corio.vercel.app)
