# Pipeline boundaries

| Concern | Package | Path |
| --- | --- | --- |
| TIGER / Canada / Nielsen shapes | `@doppler-group/fieldwise-shapes-build` | `services/fieldwise-shapes/pipeline` |
| GeoJSON CDN export (`yarn build`, `dist/`) | shapes-build | same |
| Demographics / migration / weather lockers | `@doppler-group/fieldwise-feeds` | `pipelines/fieldwise-feeds` |
| FCC / enrichment attribute ingest | fieldwise-feeds | same |
| `yarn lockers` / Rally push | fieldwise-feeds only | same |

Geo ingest runs in **shapes**. Attribute compile + locker publish runs in **feeds**.
