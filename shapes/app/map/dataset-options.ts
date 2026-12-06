import type { LayerDatasetOptions } from '@local-hosting/waystone/ui/layer-datasets';

export function datasetFetchBaseUrl(options: LayerDatasetOptions): string | undefined {
  return options.baseUrl ?? options.attrs?.['cdn-base'];
}

export function datasetAttr(options: LayerDatasetOptions, name: string): string | undefined {
  return options.attrs?.[name];
}

export function datasetHasAttr(options: LayerDatasetOptions, name: string): boolean {
  return options.attrs?.[name] === 'true' || Boolean(options.attrs?.[name]);
}
