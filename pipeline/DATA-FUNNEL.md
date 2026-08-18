# Data funnel — GeoJSON CDN

Ingest geographic sources, compile crosswalks and shapes, export to `dist/` for the Globe CDN.

**Platform lockers** (demographics, migration, weather) → [`pipelines/fieldwise-feeds`](../../../pipelines/fieldwise-feeds).

## Stacks (this package)

| Stack | Output |
| --- | --- |
| `us-geo-index` | ZIP↔H3 crosswalks, county/DMA reference for export |
| `platform-geo` | Optional local GeoJSON layer buckets |

## Funnel

```text
adapters/census + nielsen + canada  →  compile us-geo-index  →  yarn dist  →  dist/
```

ACS attribute rows and Trustbase lockers are **not** published from this package.
