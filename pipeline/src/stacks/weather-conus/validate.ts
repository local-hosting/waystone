import * as fs from 'fs';
import * as path from 'path';
import { WEATHER_BUILD } from '../../repo-paths.js';

export function validateWeatherConus(): void {
  const catalogPath = path.join(WEATHER_BUILD, 'catalog.json');
  if (!fs.existsSync(catalogPath)) {
    throw new Error(`Missing weather catalog at ${catalogPath}`);
  }
  const regionsDir = path.join(WEATHER_BUILD, 'regions');
  if (!fs.existsSync(regionsDir)) {
    throw new Error(`Missing weather regional shards at ${regionsDir}`);
  }
}
