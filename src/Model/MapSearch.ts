export class MapSearch {
    async geocodePostcode(
        postcode: string,
        countryCode: string
    ): Promise<{ lat: number; lng: number } | null> {
        const geocoder = new google.maps.Geocoder();
        const address = countryCode.toLowerCase() === "gb"
            ? postcode.toUpperCase().replace(/\s/g, "").replace(/^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/, "$1 $2")
            : postcode.trim();

        return new Promise((resolve, reject) => {
            geocoder.geocode({address, componentRestrictions: {country: countryCode}}, (results, status) => {
                if (status === "ZERO_RESULTS") {
                    resolve(null);
                    return;
                }
                const location = results?.[0]?.geometry.location;
                if (status !== "OK" || !location) {
                    reject(new Error(`Postcode lookup failed (${status})`));
                    return;
                }
                resolve({lat: location.lat(), lng: location.lng()});
            });
        });
    }

    calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;

        const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) *
            Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) ** 2;

        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
