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
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const current = sellers.find(seller => seller.id === selectedId);
    const options = getMapTheme(config.data.mapTheme)?.markerOptions;

    return (
        <>
            {sellers.map((seller, index) => (
                <Marker
                    key={seller.id}
                    options={{
                        ...options,
                        optimized: false,
                        title: seller.name.trim() || `Seller ${index + 1}`,
                    }}
                    position={{ lat: seller.lat, lng: seller.lng }}
                    onClick={() => setSelectedId(seller.id)}
                />
            ))}

            {current && (
                <SellerInfo
                    seller={current as SellerWithDistance}
                    unitLabel={getUnitLabel(config.data.country)}
                    onClose={() => setSelectedId(null)}
                />
            )}
        </>
    );
}
