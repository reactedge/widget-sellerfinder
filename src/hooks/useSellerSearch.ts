import {useEffect, useMemo, useRef, useState} from "react";
import {MapSearch} from "../Model/MapSearch.ts";
import {categoriesOf, SellerSearchService} from "../domain/sellerSearch.service.ts";
import type {ResolvedSellerFinderConfig, Seller} from "../domain/seller.types.ts";

function publishResults(sellers: readonly Seller[]) {
    window.dispatchEvent(new CustomEvent("reactedge:seller-results", {detail: {sellers}}));
}

export function useSellerSearch(config: ResolvedSellerFinderConfig) {
    const mapSearch = useMemo(() => new MapSearch(), []);
    const [results, setResults] = useState(config.data.sellers);
    const latest = useRef<readonly Seller[] | null>(null);

    useEffect(() => {
        const reply = () => {
            if (latest.current !== null) publishResults(latest.current);
        };
        window.addEventListener("reactedge:request-seller-results", reply);
        return () => window.removeEventListener("reactedge:request-seller-results", reply);
    }, []);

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
        latest.current = result.sellers;
        publishResults(result.sellers);
        return true;
    }

    return {listedSellers, selected, setSelected, currentCenter, handleSearch};
}
