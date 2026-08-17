# globe-shapes-build

Workspace package **`@doppler-group/globe-shapes-build`** — ingest geographic sources and export **GeoJSON shapes** to `../dist/` for the Globe CDN.

## Commands (from repo root)

```bash
cd services/globe-static
yarn build                 # dist --no-markets
yarn ingest:us:counties    # TIGER counties
yarn shapes dist --dry-run # CLI passthrough
```

## Not in this package

- Trustbase locker publish → [`pipelines/globe-pipeline`](../../../pipelines/globe-pipeline)
- ACS / migration / weather attribute layers → globe-pipeline
