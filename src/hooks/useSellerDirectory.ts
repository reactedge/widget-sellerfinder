import {useEffect, useState} from "react";
import {fetchSellers} from "../domain/directory.ts";
import type {SellerWithDistance} from "../domain/seller.types.ts";

type DirectoryState =
    | {status: "loading" | "error" | "empty"}
    | {status: "ready"; sellers: readonly SellerWithDistance[]};

export function useSellerDirectory(url: string) {
    const [state, setState] = useState<DirectoryState>({status: "loading"});

    useEffect(() => {
        if (state.status !== "loading") return;

        const controller = new AbortController();
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
        fetchSellers(url, signal).then(sellers => {
            if (controller.signal.aborted) return;
            setState(sellers.length ? {status: "ready", sellers} : {status: "empty"});
        }).catch(() => {
            if (!controller.signal.aborted) setState({status: "error"});
        });
        return () => controller.abort();
    }, [url, state.status]);

    return {state, retry: () => setState({status: "loading"})};
}
