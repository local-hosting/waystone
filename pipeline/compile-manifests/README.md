# Compile manifests

Geo compile manifests for fieldwise-shapes (e.g. `us-geo-index` crosswalks).

Attribute layers (demographics, migration, weather) compile and publish from **[fieldwise-feeds](https://github.com/doppler-group/fieldwise-feeds)**:

```bash
cd ../../fieldwise-feeds
yarn lockers
```

This package exports **GeoJSON shapes and crosswalks to the Globe CDN** only.

See [`BOUNDARIES.md`](../BOUNDARIES.md) for the shapes vs feeds split.
