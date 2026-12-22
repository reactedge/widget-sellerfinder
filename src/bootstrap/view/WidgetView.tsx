import {readPreviewConfig} from "../config/Config.ts";
import {TranslationStateProvider} from "../../state/Translation/TranslationStateProvider.tsx";
import {MapLoading} from "../../components/SellerListing/Map/MapLoading.tsx";

export function WidgetView({contract}: {contract: unknown}) {
    const config = readPreviewConfig(contract);
    return (
        <TranslationStateProvider translations={config.translations}>
            <MapLoading />
        </TranslationStateProvider>
    );
}
