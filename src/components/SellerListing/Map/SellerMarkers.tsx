import {Marker} from "@react-google-maps/api";
import {useState} from "react";
import type {ResolvedSellerFinderConfig, Seller, SellerWithDistance} from "../../../domain/seller.types.ts";
import {getUnitLabel} from "../../../domain/sellerSearch.service.ts";
import {getMapTheme} from "./mapThemes.ts";
import {SellerInfo} from "./SellerInfo.tsx";

interface Props {
    readonly sellers: readonly Seller[];
    readonly config: ResolvedSellerFinderConfig;
}

export function SellerMarkers({sellers, config}: Props) {
    const [selected, setSelected] = useState<SellerWithDistance | null>(null);
    const options = getMapTheme(config.data.mapTheme)?.markerOptions;

    return (
        <>
            {sellers.map(seller => (
                <Marker
                    key={seller.id}
                    {...(options && {options})}
                    position={{ lat: seller.lat, lng: seller.lng }}
                    onClick={() => setSelected(seller as SellerWithDistance)}
                />
            ))}

            {selected && (
                <SellerInfo
                    seller={selected}
                    unitLabel={getUnitLabel(config.data.country)}
                    onClose={() => setSelected(null)}
                />
            )}
        </>
    );
}
