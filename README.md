# @corio-platforms/cdn

Globe CDN — Vercel host, URL paths, edge routing, and types in one app.

| Path | Role |
| --- | --- |
| `src/` | `@corio-platforms/cdn/paths`, `/edge`, `/types`, `/client` |
| `build/` | Static export from pipeline (`yarn cdn:export`) |
| `middleware.ts` | Vercel edge (uses `_generated/edge`) |

## Commands (corio root)

```bash
yarn cdn:export    # pipeline → apps/cdn/build/
yarn cdn:deploy    # Vercel prod
```

Production: [cdn-corio.vercel.app](https://cdn-corio.vercel.app)
