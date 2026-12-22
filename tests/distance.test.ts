import assert from "node:assert/strict";
import test from "node:test";
import {formatDistance} from "../src/domain/sellerSearch.service.ts";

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
