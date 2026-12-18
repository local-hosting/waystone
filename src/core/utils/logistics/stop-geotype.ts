/**
 * Roadside stop types.
 * Slugs are geotypes venue names (`gas_station`, `cafe`, …).
 * Maki names match `data/maki-by-slug.yml` in the geotypes catalog.
 * The two ends of a drive keep the city name and a city icon.
 */

export type StopGeotype = {
  slug: string;
  label: string;
  /** Mapbox Maki icon name. */
  maki: string;
};

const CITY: StopGeotype = { slug: 'city_hall', label: 'City', maki: 'town-hall' };

const ROADSIDE: readonly StopGeotype[] = [
  { slug: 'gas_station', label: 'Gas Station', maki: 'fuel' },
  { slug: 'cafe', label: 'Cafe', maki: 'cafe' },
  { slug: 'restaurant', label: 'Restaurant', maki: 'restaurant' },
  { slug: 'convenience_store', label: 'Convenience Store', maki: 'convenience' },
  { slug: 'hotel', label: 'Hotel', maki: 'lodging' },
  { slug: 'motel', label: 'Motel', maki: 'lodging' },
  { slug: 'truck_stop', label: 'Truck Stop', maki: 'warehouse' },
  { slug: 'charging_station', label: 'Charging Station', maki: 'charging-station' },
];

export function geotypeForStop(index: number, count: number): StopGeotype {
  if (count <= 2 || index <= 0 || index >= count - 1) return CITY;
  return ROADSIDE[(index - 1) % ROADSIDE.length] ?? CITY;
}
