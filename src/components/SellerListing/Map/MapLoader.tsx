import {LoadScript} from "@react-google-maps/api";
import {useState, type ComponentProps} from "react";

export function MapLoader({children, ...props}: Omit<ComponentProps<typeof LoadScript>, "id">) {
    // Keep ownership stable when our own script finishes loading and the map re-renders.
    const [alreadyLoaded] = useState(() => typeof window.google?.maps?.Map === "function");

    return (
        <>
            {alreadyLoaded ? children : <LoadScript {...props}>{children}</LoadScript>}
        </>
    );
}
