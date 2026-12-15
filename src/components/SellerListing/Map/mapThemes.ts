import type {MapThemeType} from "../../../domain/seller.types.ts";

const cream = "#F7F4EE";
const navy = "#233F78";
const burgundy = "#8B304A";
const orange = "#FF782D";
const artistClay = "#9C554E";

const mutedMapOptions: google.maps.MapOptions = {
    backgroundColor: cream,
    mapTypeControl: false,
    streetViewControl: false,
    styles: [
        { elementType: "geometry", stylers: [{ color: cream }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#525B69" }] },
        { elementType: "labels.text.stroke", stylers: [{ color: cream }] },
        { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#E5EADD" }] },
        { featureType: "road", elementType: "geometry.fill", stylers: [{ color: "#FFFFFF" }] },
        { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#D9CFBD" }] },
        { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#BCC1BA" }] },
        { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: navy }] },
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#C9DDE5" }] },
        { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#536E80" }] },
        { featureType: "poi", stylers: [{ visibility: "off" }] },
        { featureType: "transit", stylers: [{ visibility: "off" }] },
    ],
};

interface MapTheme {
    options: google.maps.MapOptions;
    markerOptions: google.maps.MarkerOptions;
    appearance: string;
}

const themes: Record<MapThemeType, MapTheme> = {
    artist: {options: mutedMapOptions, markerOptions: createMarkerOptions(artistClay), appearance: "muted"},
    cafe: {options: mutedMapOptions, markerOptions: createMarkerOptions(burgundy), appearance: "muted"},
    tradesman: {options: mutedMapOptions, markerOptions: createMarkerOptions(orange), appearance: "muted"},
};

export function getMapTheme(type?: MapThemeType) {
    return type ? themes[type] : undefined;
}

function createMarkerOptions(color: string): google.maps.MarkerOptions {
    const pin = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="28" viewBox="0 0 28 36">
    <path d="M14 34C11 30 1 21 1 14a13 13 0 1 1 26 0c0 7-10 16-13 20Z" fill="${color}" stroke="white" stroke-width="2"/>
    <circle cx="14" cy="14" r="5" fill="${cream}"/>
</svg>`;

    return {icon: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(pin)}`};
}
