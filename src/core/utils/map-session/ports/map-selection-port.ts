import type { MapSelection } from '../../map-runtime';
import type { MapSelectionPort } from '../../../types/map-session';

export type { MapSelectionPort };

/** Identity resolver used when a host does not supply a selection port. */
export function identityMapSelection(
  id: string,
  kind?: string,
  extras?: Pick<MapSelection, 'coordinates' | 'properties'>,
): MapSelection {
  return {
    id,
    kind,
    coordinates: extras?.coordinates,
    properties: extras?.properties,
  };
}
