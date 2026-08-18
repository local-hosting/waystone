# globe-shapes-build

Workspace package **`@doppler-group/fieldwise-shapes-build`** — ingest geographic sources and export **GeoJSON shapes** to `../dist/` for the Globe CDN.

## Commands (from repo root)

```bash
cd services/fieldwise-shapes
yarn build                 # dist --no-markets
yarn ingest:us:counties    # TIGER counties
yarn shapes dist --dry-run # CLI passthrough
```

## Not in this package

- Trustbase locker publish → [`pipelines/fieldwise-feeds`](../../../pipelines/fieldwise-feeds)
- ACS / migration / weather attribute layers → fieldwise-feeds

See [`BOUNDARIES.md`](BOUNDARIES.md) for the shapes vs fieldwise-feeds split.
