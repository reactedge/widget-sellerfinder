import {WidgetRoot} from "../widget-root.tsx";
import {createRoot} from "react-dom/client";
import type {RuntimeWidgetOptions} from "@reactedge/public-api/WidgetOptions.ts";
import {mountHost} from "../mountHost.ts";

export function Widget({
   container,
   contract,
   runtime
}: RuntimeWidgetOptions) {
    const host = mountHost(container);

    createRoot(host).render(
        <WidgetRoot
            contract={contract}
            runtime={runtime}
        />
    );
}
