import type { UIProviderConfig } from '../../../providers/types';
export type SlotEnsureInput = {
    existingProvider: string | null;
    collectionProvider?: string | null;
    collectionApiKey: string | null;
    collectionAccessToken?: string | null;
    mapStyle: string | null;
    minZoom: number | null;
    maxZoom: number | null;
    mapboxConfig?: UIProviderConfig;
    maptilerConfig?: UIProviderConfig;
};
export type SlotEnsureOptions = {
    provider?: string;
    apiKey?: string | null;
    accessToken?: string | null;
    mapStyle?: string | null;
    minZoom?: number | null;
    maxZoom?: number | null;
};
/** Provider + credentials for pool-managed ws-map children (fills only missing attrs). */
export declare function resolveSlotEnsureOptions(input: SlotEnsureInput): SlotEnsureOptions;
export type SlotCredentialInput = {
    slotProvider: string | null;
    slotAccessToken: string | null;
    slotApiKey: string | null;
    collectionProvider: string | null;
    collectionAccessToken: string | null;
    collectionApiKey: string | null;
    mapboxConfig?: UIProviderConfig;
    maptilerConfig?: UIProviderConfig;
};
/** True when the slot or collection/registry can supply basemap credentials for activate. */
export declare function slotHasBasemapCredentials(input: SlotCredentialInput): boolean;
