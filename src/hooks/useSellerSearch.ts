import {useEffect, useMemo, useState} from "react";
import {SellerResultsPublisher} from "../Model/SellerResultsPublisher.ts";
import {MapSearch} from "../Model/MapSearch.ts";
import {categoriesOf, SellerSearchService} from "../domain/sellerSearch.service.ts";
import type {ResolvedSellerFinderConfig, SellerSearchViewport, SellerWithDistance} from "../domain/seller.types.ts";

export function useSellerSearch(config: ResolvedSellerFinderConfig, sellers: readonly SellerWithDistance[]) {
    const mapSearch = useMemo(() => new MapSearch(), []);
    const [results, setResults] = useState<readonly SellerWithDistance[]>(sellers);
    const [publisher] = useState(() => new SellerResultsPublisher());
    useEffect(() => publisher.listenForRequests(), [publisher]);

    const [selected, setSelected] = useState("");
    const listedSellers = useMemo(() => selected
        ? results.filter(seller => categoriesOf(seller).includes(selected))
        : results, [results, selected]);
    const [viewport, setViewport] = useState<SellerSearchViewport>({
        center: config.data.defaultCenter,
        radiusKm: null
    });
    const sellerSearchService = useMemo(
        () => new SellerSearchService({sellers, defaultCenter: config.data.defaultCenter}, mapSearch),
        [mapSearch, config.data.defaultCenter, sellers]
    );

    const handleSearch = async (postcode: string, radius: number, speciality: string) => {
        const result = await sellerSearchService.search(postcode, radius, config.data.country, speciality);

        if (!result) return false;

        setSelected("");
        setResults(result.sellers);
        setViewport({center: result.center, radiusKm: result.radiusKm});
        publisher.publish(result.sellers);
        return true;
    }

    return {listedSellers, selected, setSelected, viewport, handleSearch};
}
