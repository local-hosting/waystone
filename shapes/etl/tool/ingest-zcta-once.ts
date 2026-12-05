import { ingestTigerGeo } from '../adapters/census/tiger/ingest-geo.js';

await ingestTigerGeo({ skipTract: true });
