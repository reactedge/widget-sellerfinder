import {SellerMap} from "./SellerListing/Map.tsx";
import {SellerSearchForm} from "./SellerListing/SellerSearch.tsx";
import {SellerResultsCards} from "./SellerListing/SellerResultsCards.tsx";
import {SpecialityButtons} from "./SellerListing/SpecialityButtons.tsx";
import {useSellerSearch} from "../hooks/useSellerSearch.ts";
import type {ResolvedSellerFinderConfig, SellerWithDistance} from "../domain/seller.types.ts";

type Props = {
    config: ResolvedSellerFinderConfig
}

export function WidgetSellerFinder({config}: Props) {
    const {listedSellers, selected, setSelected, currentCenter, handleSearch} = useSellerSearch(config);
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
