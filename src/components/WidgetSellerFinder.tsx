import {MapLoading} from "./SellerListing/Map/MapLoading.tsx";
import {DirectoryResults} from "./WidgetSellerFinder/DirectoryResults.tsx";
import type {ResolvedSellerFinderConfig} from "../domain/seller.types.ts";
import {useSellerDirectory} from "../hooks/useSellerDirectory.ts";
import {useTranslationState} from "../state/Translation/useTranslationState.ts";

export function WidgetSellerFinder({config}: {config: ResolvedSellerFinderConfig}) {
    const {state, retry} = useSellerDirectory(config.integrations.directoryApi.url);
    const {t} = useTranslationState();

    return (
        <>
            {state.status === "loading" && <MapLoading />}
            {state.status === "error" && (
                <section role="alert">
                    <p>{t("The seller directory could not be loaded.")}</p>
                    <button type="button" className="sellerSearchForm__button" onClick={retry}>{t("Try again")}</button>
                </section>
            )}
            {state.status === "empty" && <p role="status">{t("No sellers are available.")}</p>}
            {state.status === "ready" && <DirectoryResults sellers={state.sellers} config={config} />}
        </>
    );
}
