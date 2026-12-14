import { useState } from "react";
import {BASE_RADIUS_KM, type ResolvedSellerFinderConfig} from "../../domain/seller.types";
import {getDistanceOptions} from "../../domain/sellerSearch.service.ts";
import {useTranslationState} from "../../state/Translation/useTranslationState.ts";

interface SearchFormProps {
    readonly onSearch: (postcode: string, distanceMiles: number) => Promise<boolean>;
    readonly config: ResolvedSellerFinderConfig
}

export function SellerSearchForm({ onSearch, config }: SearchFormProps) {
    const [postcode, setPostcode] = useState("");
    const [distance, setDistance] = useState(BASE_RADIUS_KM[0] as number);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const {t} = useTranslationState();

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (pending || !postcode.trim()) return;
        setPending(true);
        setError(null);
        try {
            const found = await onSearch(postcode.trim(), distance);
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
                type="text"
                placeholder={t("Enter postcode")}
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                required
                className="sellerSearchForm__input"
            />

            <select
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                className="sellerSearchForm__select"
            >
                {getDistanceOptions(config.data.country).map(option => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>

            <button type="submit" className="sellerSearchForm__button" disabled={pending}>
                {t("Search")}
            </button>
            {error && <span role="alert">{error}</span>}
        </form>
    );
}
