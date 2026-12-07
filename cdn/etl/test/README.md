# Tests

Vitest suites under `etl/test/`. Pipeline compile implementations live in `etl/src/compiles/`.

```text
etl/test/
  mocks/               waystone seed helpers
  helpers/             shared test utilities
  unit/
    01-ingest/ … 07-validate/   one folder per pipeline step
    shared/                     demographics, pipeline order, stack registry
    lockers/                    naming, seeds, H3 cells, venue sync, shard buckets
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
