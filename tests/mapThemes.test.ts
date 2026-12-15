import assert from "node:assert/strict";
import test from "node:test";
import {getMapTheme} from "../src/components/SellerListing/Map/mapThemes.ts";
import {parseConfig} from "../src/bootstrap/config/ConfigSchema.ts";
import sellers from "../public/default.json" with {type: "json"};

test("the artist theme changes only the Café pin fill to Artist Club clay", () => {
    const config = parseConfig({...sellers, data: {...sellers.data, mapTheme: "artist"}});
    const artist = getMapTheme(config.data.mapTheme);
    const cafe = getMapTheme("cafe");
    assert.ok(artist && cafe && typeof cafe.markerOptions.icon === "string");
    const pin = decodeURIComponent(cafe.markerOptions.icon);
    assert.match(pin, /fill="#8B304A"/);
    assert.deepEqual(artist, {
        ...cafe,
        markerOptions: {...cafe.markerOptions, icon: cafe.markerOptions.icon.replace("%238B304A", "%239C554E")},
    });
});
