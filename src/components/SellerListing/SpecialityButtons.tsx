import type {Seller} from "../../domain/seller.types.ts";
import {getSpecialities} from "../../domain/sellerSearch.service.ts";
import {useTranslationState} from "../../state/Translation/useTranslationState.ts";
import {specialityIcon} from "./specialityIcon.ts";

interface Props {
    sellers: readonly Seller[];
    selected: string;
    onSelect: (name: string) => void;
}

export function SpecialityButtons({sellers, selected, onSelect}: Props) {
    const {t} = useTranslationState();
    const names = getSpecialities(sellers);

    return (
        names.length > 0 && (
            <section className="sellerSpecialities" aria-label={t("Filter results by speciality")}>
                {names.map(name => (
                    <button key={name} type="button" aria-pressed={name === selected}
                        onClick={() => onSelect(name === selected ? "" : name)}>
                        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                            <path d={specialityIcon(name)} />
                        </svg>
                        {name}
                    </button>
                ))}
            </section>
        )
    );
}
