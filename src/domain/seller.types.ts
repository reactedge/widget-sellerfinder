/* -------------------- */
/* Widget Contract      */
/* -------------------- */

export interface Seller {
    readonly id: string;
    readonly name: string;
    readonly category: string;
    readonly categories?: readonly string[] | undefined;
    readonly lat: number;
    readonly lng: number;
    readonly description: string;
    readonly website?: string | undefined;
    readonly rating?: number | undefined;
    readonly hours?: string;
}

export type SellerWithDistance = Seller & { distance: number | null };


export interface SellerFinderWidgetConfig {
    readonly data: SellerFinderDataConfig;
    readonly integration?: {
        readonly requires?: readonly GoogleMapsIntegrationName[];
    };
    readonly translations?: TranslationsConfig
}

export const mapThemeTypes = ["cafe", "tradesman", "artist"] as const;
export type MapThemeType = typeof mapThemeTypes[number];

export interface SellerFinderDataConfig {
    readonly mapTheme?: MapThemeType | undefined;
    readonly showListing?: boolean | undefined;
    readonly collapsedListingLabel?: string | undefined;
    readonly sellers: readonly Seller[];
    readonly defaultCenter: LatLng;
    readonly zoom: number;
    readonly country: string
}

export type LatLng = {
    readonly lat: number;
    readonly lng: number;
};

export type GoogleMapsIntegrationName = 'googleMaps';

/* -------------------- */
/* Runtime              */
/* -------------------- */

export interface ReactEdgeRuntimeConfig {
    readonly integrations: ReactEdgeRuntimeIntegrations;
}

export interface ReactEdgeRuntimeIntegrations {
    readonly googleMaps?: {
        readonly apiKey: string;
    };
}

export type TranslationsConfig = Record<string, string> | undefined;


/* -------------------- */
/* Resolved Config      */
/* -------------------- */

export interface ResolvedSellerFinderConfig {
    readonly data: SellerFinderDataConfig;
    readonly integrations: ReactEdgeRuntimeIntegrations;
    readonly translations: TranslationsConfig
}

export type DistanceUnit = 'km' | 'mi';

export interface DistanceOption {
    label: string;
    value: number;
}

export const BASE_RADIUS_KM = [10, 50, 200, 500];
export const BASE_RADIUS_MI = [10, 30, 100, 300];
