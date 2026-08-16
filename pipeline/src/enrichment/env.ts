function firstEnv(...names: string[]): string | undefined {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return undefined;
}

export function resolveGooglePlacesApiKey(): string | undefined {
  return firstEnv('GOOGLE_PLACES_API_KEY', 'GOOGLE_API_KEY');
}

export function resolveYelpApiKey(): string | undefined {
  return firstEnv('YELP_API_KEY');
}

export function resolveDeweyApiKey(): string | undefined {
  return firstEnv('DEWEY_API_KEY', 'SAFEGRAPH_API_KEY');
}

export function resolveEsriApiKey(): string | undefined {
  return firstEnv('ESRI_API_KEY', 'ARCGIS_API_KEY');
}

export function resolveTomorrowIoApiKey(): string | undefined {
  return firstEnv('TOMORROW_IO_API_KEY', 'TOMORROWIO_API_KEY');
}
