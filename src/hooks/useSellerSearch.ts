import {useEffect, useMemo, useState} from "react";
import {SellerResultsPublisher} from "../Model/SellerResultsPublisher.ts";
import {MapSearch} from "../Model/MapSearch.ts";
import {categoriesOf, SellerSearchService} from "../domain/sellerSearch.service.ts";
import type {ResolvedSellerFinderConfig, Seller} from "../domain/seller.types.ts";

export function useSellerSearch(config: ResolvedSellerFinderConfig) {
    const mapSearch = useMemo(() => new MapSearch(), []);
    const [results, setResults] = useState<readonly Seller[]>(config.data.sellers);
    const [publisher] = useState(() => new SellerResultsPublisher());
    useEffect(() => publisher.listenForRequests(), [publisher]);

    const [selected, setSelected] = useState("");
    const listedSellers = useMemo(() => selected
        ? results.filter(seller => categoriesOf(seller).includes(selected))
        : results, [results, selected]);
    const [currentCenter, setCurrentCenter] = useState(config.data.defaultCenter);
    const sellerSearchService = useMemo(
        () => new SellerSearchService(config.data, mapSearch),
        [mapSearch, config.data]
    );

    const handleSearch = async (postcode: string, radius: number, speciality: string) => {
        const result = await sellerSearchService.search(postcode, radius, config.data.country, speciality);

        if (!result) return false;

        setSelected("");
        setResults(result.sellers);
        setCurrentCenter(result.center);
        publisher.publish(result.sellers);
        return true;
    }

    return {listedSellers, selected, setSelected, currentCenter, handleSearch};
}
