import {useEffect, useState} from "react";
import {MapLoading} from "./Map/MapLoading.tsx";
import {MapLoader} from "./Map/MapLoader.tsx";
import { GoogleMap } from "@react-google-maps/api";
import {SellerMarkers} from "./Map/SellerMarkers.tsx";
import type {ResolvedSellerFinderConfig, Seller, SellerSearchViewport} from "../../domain/seller.types.ts";
import {useTranslationState} from "../../state/Translation/useTranslationState.ts";
import {getMapTheme} from "./Map/mapThemes.ts";

interface SellerMapProps {
    readonly sellers: readonly Seller[];
    readonly viewport: SellerSearchViewport;
    readonly config: ResolvedSellerFinderConfig
}

export function SellerMap({ sellers, viewport, config }: SellerMapProps) {
    const [failed, setFailed] = useState(false);
    const [map, setMap] = useState<google.maps.Map | null>(null);
    const apiKey = config.integrations.googleMaps.apiKey;
    const {t} = useTranslationState();
    const theme = getMapTheme(config.data.mapTheme);

    useEffect(() => {
        if (!map) return;

        if (viewport.radiusKm !== null) {
            const bounds = new google.maps.Circle({
                center: viewport.center,
                radius: viewport.radiusKm * 1000
            }).getBounds();
            if (bounds) {
                map.fitBounds(bounds, 32);
                return;
            }
        }

        map.setCenter(viewport.center);
        map.setZoom(config.data.zoom);
    }, [map, viewport, config.data.zoom]);

    const loading = failed ? <p role="alert">{t("Map unavailable")}</p> : <MapLoading />;

    return (
        <MapLoader googleMapsApiKey={apiKey} loadingElement={loading} onError={() => setFailed(true)}>
            <section className="sellerMap" data-theme={theme?.appearance}>
                <output className="sellerMap__title">
                    {sellers.length === 1
                        ? t('%1 seller found', sellers.length)
                        : t('%1 sellers found', sellers.length)}
                </output>

                <GoogleMap
                    {...(theme && {options: theme.options})}
                    mapContainerStyle={{ width: "100%", height: "400px" }}
                    center={config.data.defaultCenter}
                    onLoad={setMap}
                    onUnmount={() => setMap(null)}
                    zoom={config.data.zoom}
                >
                    <SellerMarkers sellers={sellers} config={config} />
                </GoogleMap>
            </section>
        </MapLoader>
    );
}
