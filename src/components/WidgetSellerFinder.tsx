import {SellerMap} from "./SellerListing/Map.tsx";
import {SellerSearchForm} from "./SellerListing/SellerSearch.tsx";
import React, {useMemo, useState} from "react";
import {MapSearch} from "../Model/MapSearch.ts";
import {SellerResultsCards} from "./SellerListing/SellerResultsCards.tsx";
import {SpecialityButtons} from "./SellerListing/SpecialityButtons.tsx";
import {categoriesOf, SellerSearchService} from "../domain/sellerSearch.service.ts";
import type {ResolvedSellerFinderConfig, SellerWithDistance} from "../domain/seller.types.ts";

type Props = {
    config: ResolvedSellerFinderConfig
}

export function WidgetSellerFinder({config}: Props) {
    const mapSearch = React.useMemo(() => new MapSearch(), []);
    const [results, setResults] = useState(config.data.sellers);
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
        return true;
    }

    const {showListing, collapsedListingLabel} = config.data;
    const cards = <SellerResultsCards sellers={listedSellers as SellerWithDistance[]} config={config} />;

    return (
        <>
            <SellerSearchForm onSearch={handleSearch} config={config} />
            <SellerMap sellers={listedSellers} currentCenter={currentCenter} config={config} />
            {showListing !== false && (collapsedListingLabel ? (
                <details className="sellerListing">
                    <summary>{collapsedListingLabel} ({listedSellers.length})</summary>
                    <SpecialityButtons sellers={listedSellers} selected={selected} onSelect={setSelected} />
                    {cards}
                </details>
            ) : cards)}
        </>
    );
}
