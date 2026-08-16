# Tests

Layout mirrors the numbered pipeline under `steps/` (thin dispatch). Implementations live in `src/`.

```text
tests/
  mocks/               geokit seed helpers
  helpers/             shared test utilities (step registry smoke)
  unit/
    01-ingest/ … 10-pack/   one folder per pipeline step (08-publish has no unit tests)
    shared/                   demographics, pipeline order, stack registry
    lockers/                  naming, seeds, H3 cells, venue sync, shard buckets
  integration/         cross-step / requires local build/ output
```

## Commands

```bash
yarn test                    # all projects
yarn test:unit               # all unit projects
yarn test:integration        # integration only
yarn test:01-ingest          # single step
```

Integration tests that read `build/` skip automatically when artifacts are missing.
