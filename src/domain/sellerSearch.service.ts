import {
    BASE_RADIUS_KM, BASE_RADIUS_MI,
    type DistanceOption,
    type LatLng,
    type Seller,
    type SellerFinderDataConfig,
    type SellerWithDistance
} from "./seller.types";
import type { MapSearch } from "../Model/MapSearch";

const KM_TO_MI = 0.621371;
const MI_TO_KM = 1 / KM_TO_MI; // avoids rounding mismatch

export interface SellerSearchResult {
    readonly sellers: readonly SellerWithDistance[];
    readonly center: LatLng;
}

export function categoriesOf(seller: Seller) {
    return [seller.category, ...(seller.categories ?? [])];
}

export function getSpecialities(sellers: readonly Seller[]): string[] {
    if (!sellers.some(seller => seller.categories?.length)) return [];
    return [...new Set(sellers.flatMap(categoriesOf))].sort((a, b) => a.localeCompare(b));
}

export class SellerSearchService {
    private readonly dataset: SellerFinderDataConfig;
    private readonly mapSearch: MapSearch;

    constructor(dataset: SellerFinderDataConfig, mapSearch: MapSearch) {
        this.dataset = dataset;
        this.mapSearch = mapSearch;
    }

    async search(
        postcode: string,
        radius: number,
        countryCode: string,
        speciality = ""
    ): Promise<SellerSearchResult | null> {

        const candidates = speciality
            ? this.dataset.sellers.filter(seller => categoriesOf(seller).includes(speciality))
            : this.dataset.sellers;

        if (!postcode.trim()) {
            return {
                sellers: candidates.map(seller => ({...seller, distance: null})),
                center: this.dataset.defaultCenter
            };
        }

        const userLocation = await this.mapSearch.geocodePostcode(postcode, countryCode);
        if (!userLocation) return null;

        const unit = countryCode.toLowerCase() === 'gb' ? 'mi' : 'km';

        const maxDistanceKm =
            unit === 'mi'
                ? radius * MI_TO_KM
                : radius;

        const sellers: SellerWithDistance[] = candidates
            .map((seller: Seller) => ({
                ...seller,
                distance: this.mapSearch.calculateDistanceKm(
                    userLocation.lat,
                    userLocation.lng,
                    seller.lat,
                    seller.lng
                )
            }))
            .filter(seller => seller.distance <= maxDistanceKm)
            .sort((a, b) => a.distance - b.distance);

        return {
            sellers,
            center: userLocation
        };
    }
}

export function getDistanceOptions(countryCode: string): DistanceOption[] {
    const isGb = countryCode.toLowerCase() === 'gb';
    const unit = isGb ? 'mi' : 'km';
    const options = isGb ? BASE_RADIUS_MI : BASE_RADIUS_KM;

    return options.map((distance) => ({
        value: distance,
        label: `${distance} ${unit}`
    }));
}

export function getUnitLabel(countryCode: string) {
    const isGb = countryCode.toLowerCase() === 'gb';
    return isGb ? 'miles' : 'km';
}

export function formatDistance(distanceKm: number, countryCode: string) {
    const unit = getUnitLabel(countryCode);
    const distance = unit === 'miles' ? distanceKm * KM_TO_MI : distanceKm;
    return `${distance.toFixed(1)} ${unit}`;
}
