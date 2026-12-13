import { GoogleMap, LoadScript } from "@react-google-maps/api";
import {SellerMarkers} from "./Map/SellerMarkers.tsx";
import type {LatLng, ResolvedSellerFinderConfig, Seller} from "../../domain/seller.types.ts";
import {useTranslationState} from "../../state/Translation/useTranslationState.ts";
import {cafeMapOptions} from "./Map/cafeTheme.ts";

interface SellerMapProps {
    readonly sellers: readonly Seller[];
    readonly currentCenter: LatLng;
    readonly config: ResolvedSellerFinderConfig
}

export function SellerMap({ sellers, currentCenter, config }: SellerMapProps) {
    const apiKey = config.integrations.googleMaps?.apiKey;
    const {t} = useTranslationState();
    const cafe = config.data.mapTheme === "cafe";

    if (apiKey === undefined) return null;

    return (
        <LoadScript googleMapsApiKey={apiKey}>
            <section className="sellerMap" data-theme={config.data.mapTheme}>
                <output className="sellerMap__title">
                    {sellers.length === 1
                        ? t('%1 seller found', sellers.length)
                        : t('%1 sellers found', sellers.length)}
                </output>

                <GoogleMap
                    key={sellers.length}
                    {...(cafe && {options: cafeMapOptions})}
                    mapContainerStyle={{ width: "100%", height: "400px" }}
                    center={currentCenter}
                    zoom={config.data.zoom}
                >
                    <SellerMarkers sellers={sellers} config={config} />
                </GoogleMap>
            </section>
        </LoadScript>
    );
}
