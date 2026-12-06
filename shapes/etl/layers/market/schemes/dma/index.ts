import { US_DMA_SCHEME, type MarketScheme } from '../../../../../app/types/market-scheme.js';
import { resolveDmaReferenceIndexCandidates, resolveDmaReferenceIndexPath } from './paths.js';

export const DMA_SCHEME: MarketScheme = US_DMA_SCHEME;

export { resolveDmaReferenceIndexPath, resolveDmaReferenceIndexCandidates, dmaSchemeReferenceIndexPath } from './paths.js';
