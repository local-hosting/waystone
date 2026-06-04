# @corio-platforms/cdn

Platform CDN — library, client, and Vercel host in one package.

## Layout

| Path | Role |
| --- | --- |
| `src/` | `@corio-platforms/cdn/paths`, `/client`, `/edge` |
| `host/build/` | Static export output (`yarn cdn:export`) |
| `host/middleware.ts` | Vercel edge (uses `host/_generated/edge`) |

## Commands (corio root)

```bash
yarn cdn:export    # pipeline → packages/cdn/host/build/
yarn cdn:deploy    # Vercel prod (runs from host/)
```

Production: [cdn-corio.vercel.app](https://cdn-corio.vercel.app)
