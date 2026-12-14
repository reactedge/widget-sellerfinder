import { useMemo, useState } from "react";
import {BASE_RADIUS_KM, type ResolvedSellerFinderConfig} from "../../domain/seller.types";
import {getDistanceOptions, getSpecialities} from "../../domain/sellerSearch.service.ts";
import {useTranslationState} from "../../state/Translation/useTranslationState.ts";

interface SearchFormProps {
    readonly onSearch: (postcode: string, radius: number, speciality: string) => Promise<boolean>;
    readonly config: ResolvedSellerFinderConfig
}

export function SellerSearchForm({ onSearch, config }: SearchFormProps) {
    const specialities = useMemo(() => getSpecialities(config.data.sellers), [config.data.sellers]);
    const [speciality, setSpeciality] = useState("");
    const [postcode, setPostcode] = useState("");
    const [distance, setDistance] = useState(BASE_RADIUS_KM[0] as number);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const {t} = useTranslationState();

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (pending || (!specialities.length && !postcode.trim())) return;
        setPending(true);
        setError(null);
        try {
            const found = await onSearch(postcode.trim(), distance, speciality);
            if (!found) setError(t("Postcode not found"));
        } catch {
            setError(t("Postcode search is unavailable. Please try again later."));
        } finally {
            setPending(false);
        }
    }

    return (
        <form className="sellerSearchForm" onSubmit={handleSubmit}>
            <input
                placeholder={t(specialities.length ? "Postcode (optional)" : "Enter postcode")}
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                aria-label={t("Postcode")} required={!specialities.length}
                className="sellerSearchForm__input"
            />
            <select aria-label={t("Search radius")} disabled={specialities.length > 0 && !postcode.trim()}
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                className="sellerSearchForm__select"
            >
                {getDistanceOptions(config.data.country).map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>

            {specialities.length > 0 && (
                <select className="sellerSearchForm__select" aria-label={t("Business speciality")}
                    value={speciality} onChange={event => setSpeciality(event.target.value)}>
                    <option value="">{t("All specialities")}</option>
                    {specialities.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
            )}
            <button type="submit" className="sellerSearchForm__button" disabled={pending}>
                {t("Search")}
            </button>
            {error && <span role="alert">{error}</span>}
        </form>
    );
}
