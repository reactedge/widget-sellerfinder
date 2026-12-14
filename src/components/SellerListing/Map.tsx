import {useState} from "react";
import {WidgetView} from "../../bootstrap/view/WidgetView.tsx";
import {MapLoader} from "./Map/MapLoader.tsx";
import { GoogleMap } from "@react-google-maps/api";
import {SellerMarkers} from "./Map/SellerMarkers.tsx";
import type {LatLng, ResolvedSellerFinderConfig, Seller} from "../../domain/seller.types.ts";
import {useTranslationState} from "../../state/Translation/useTranslationState.ts";
import {getMapTheme} from "./Map/mapThemes.ts";

interface SellerMapProps {
    readonly sellers: readonly Seller[];
    readonly currentCenter: LatLng;
    readonly config: ResolvedSellerFinderConfig
}

export function SellerMap({ sellers, currentCenter, config }: SellerMapProps) {
    const [failed, setFailed] = useState(false);
    const apiKey = config.integrations.googleMaps?.apiKey;
    const {t} = useTranslationState();
    const theme = getMapTheme(config.data.mapTheme);

    if (apiKey === undefined) return null;
    const loading = failed ? <p role="alert">{t("Map unavailable")}</p> : <WidgetView t={t} />;

    return (
        <MapLoader googleMapsApiKey={apiKey} loadingElement={loading} onError={() => setFailed(true)}>
            <section className="sellerMap" data-theme={theme?.appearance}>
                <output className="sellerMap__title">
                    {sellers.length === 1
                        ? t('%1 seller found', sellers.length)
                        : t('%1 sellers found', sellers.length)}
                </output>

                <GoogleMap
                    key={sellers.length}
                    {...(theme && {options: theme.options})}
                    mapContainerStyle={{ width: "100%", height: "400px" }}
                    center={currentCenter}
                    zoom={config.data.zoom}
                >
                    <SellerMarkers sellers={sellers} config={config} />
                </GoogleMap>
            </section>
        </MapLoader>
    );
}
