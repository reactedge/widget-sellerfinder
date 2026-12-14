import {ShadowHostProvider} from "@reactedge/framework/host.ts";
import {styles} from "../styles/entry.ts";

export function mountHost(container: HTMLElement): ShadowRoot {
    const shadow = new ShadowHostProvider(styles).getMountedHost(container);
    // React owns only the shadow tree. Retire the server placeholder in the light DOM.
    container.querySelectorAll(".sellerFinderLoading").forEach(loader => loader.remove());
    return shadow;
}
