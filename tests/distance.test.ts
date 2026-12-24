import assert from "node:assert/strict";
import test from "node:test";
import {SellerSearchService, formatDistance} from "../src/domain/sellerSearch.service.ts";

test("GB distances convert kilometres to miles before rounding", () => {
    assert.equal(formatDistance(11.12, "GB"), "6.9 miles");
    assert.equal(formatDistance(11.12, "gb"), "6.9 miles");
});

test("metric distances remain in kilometres", () => {
    assert.equal(formatDistance(11.12, "fr"), "11.1 km");
});

test("a seller at the search location displays zero in the configured unit", () => {
    assert.equal(formatDistance(0, "gb"), "0.0 miles");
    assert.equal(formatDistance(0, "fr"), "0.0 km");
});

const center = {lat: 51.5074, lng: -0.1278};
const defaultCenter = {lat: 54.5, lng: -3};
const service = new SellerSearchService({sellers: [], defaultCenter}, {
    geocodePostcode: async () => center,
    calculateDistanceKm: () => 0
});

test("postcode searches expose the same radius in kilometres used to filter sellers", async () => {
    const miles = await service.search("SW1A 1AA", 10, "gb");
    assert.ok(miles);
    assert.deepEqual(miles.center, center);
    assert.ok(miles.radiusKm !== null && Math.abs(miles.radiusKm - 16.09344) < 0.0001);
    assert.deepEqual(miles.sellers, []);

    const kilometres = await service.search("75001", 50, "fr");
    assert.equal(kilometres?.radiusKm, 50);
});

test("searches without a postcode restore the configured centre without a radius", async () => {
    const result = await service.search("", 10, "gb");
    assert.deepEqual(result, {sellers: [], center: defaultCenter, radiusKm: null});
});

test("an unsuccessful postcode lookup does not produce a new viewport", async () => {
    const missing = new SellerSearchService({sellers: [], defaultCenter}, {
        geocodePostcode: async () => null,
        calculateDistanceKm: () => 0
    });
    assert.equal(await missing.search("missing", 10, "gb"), null);
});
