import { setEnsureMapProvider } from './map-provider-ensure';
import { ensureMapboxMapProvider } from '../../../providers/ensure-map-provider-mapbox';

setEnsureMapProvider(ensureMapboxMapProvider);
