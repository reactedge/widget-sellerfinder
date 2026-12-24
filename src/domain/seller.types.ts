import type {ResolvedWidgetConfig} from "../bootstrap/config/Config.ts";
import type { SellerSummary } from "../../api/types/ssr.js";

/* -------------------- */
/* Widget Contract      */
/* -------------------- */

export interface Seller extends Readonly<SellerSummary> {
    readonly categories?: readonly string[] | undefined;
    readonly lat: number;
    readonly lng: number;
    readonly rating?: number | undefined;
    readonly hours?: string;
}

export type SellerWithDistance = Seller & { distance: number | null };


export const mapThemeTypes = ["cafe", "tradesman", "artist"] as const;
export type MapThemeType = typeof mapThemeTypes[number];

export interface SellerDataset {
    readonly sellers: readonly Seller[];
    readonly defaultCenter: LatLng;
}

export type LatLng = {
    readonly lat: number;
    readonly lng: number;
};

export interface SellerSearchViewport {
    readonly center: LatLng;
    readonly radiusKm: number | null;
}

export type TranslationsConfig = Record<string, string> | undefined;


/* -------------------- */
/* Resolved Config      */
/* -------------------- */

export type ResolvedSellerFinderConfig = ResolvedWidgetConfig;

export type DistanceUnit = 'km' | 'mi';

export interface DistanceOption {
    label: string;
    value: number;
}

export const BASE_RADIUS_KM = [10, 50, 200, 500];
export const BASE_RADIUS_MI = [10, 30, 100, 300];
