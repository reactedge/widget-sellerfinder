import {useRef, type SyntheticEvent} from "react";

function parentOf(element: Element): Element | null {
    const root = element.getRootNode();
    return element.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
}

function scrollView(list: HTMLElement): Element {
    for (let parent = parentOf(list); parent; parent = parentOf(parent)) {
        if (/^(auto|scroll|overlay)$/.test(getComputedStyle(parent).overflowY)) return parent;
    }
    return document.scrollingElement ?? document.documentElement;
}

export function useListingScroll() {
    const origin = useRef<{view: Element; top: number; target: number} | null>(null);

    return ({currentTarget: list}: SyntheticEvent<HTMLDetailsElement>) => {
        const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
        if (!list.open) {
            const previous = origin.current;
            origin.current = null;
            if (previous && Math.abs(previous.view.scrollTop - previous.target) <= 1) {
                previous.view.scrollTo({top: previous.top, behavior});
            }
            return;
        }

        const map = list.parentElement?.querySelector(".sellerMap__canvas");
        if (!map) return;
        const view = scrollView(list);
        const top = view.scrollTop;
        const target = Math.min(top + map.clientHeight / 3, view.scrollHeight - view.clientHeight);
        origin.current = {view, top, target};
        view.scrollTo({top: target, behavior});
    };
}
