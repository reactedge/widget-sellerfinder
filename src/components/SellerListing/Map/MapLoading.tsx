import {useTranslationState} from "../../../state/Translation/useTranslationState.ts";

export function MapLoading() {
    const {t} = useTranslationState();
    return (
        <section className="sellerFinderLoading" role="status" aria-atomic="true">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <circle cx="24" cy="24" r="21" stroke="currentColor" strokeOpacity=".15" strokeWidth="3" />
                <path d="M24 3a21 21 0 0 1 21 21" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                <path d="M24 36s-9-9-9-14a9 9 0 1 1 18 0c0 5-9 14-9 14Z" fill="var(--accent, #8B304A)" />
                <circle cx="24" cy="22" r="3" fill="white" />
            </svg>
            {t("Loading map…")}
        </section>
    );
}
