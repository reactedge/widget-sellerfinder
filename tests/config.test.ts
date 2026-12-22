import assert from "node:assert/strict";
import test from "node:test";
import traders from "../public/tradesman.json" with {type: "json"};
import {readPreviewConfig, readWidgetConfig} from "../src/bootstrap/config/Config.ts";

const runtime = {integrations: {googleMaps: {apiKey: " test-key ", placeId: "unused"}, unrelated: {}}};

test("preview and browser preserve the normalised contract and only the browser receives the Maps key", () => {
    const data = {...traders.data, collapsedListingLabel: "  Local traders  "};
    const contract = {...traders, data};
    const preview = readPreviewConfig(contract);
    const browser = readWidgetConfig(contract, runtime);
    assert.ok(Object.isFrozen(preview) && Object.isFrozen(browser));
    assert.deepEqual(preview, {...contract, data: {...data, collapsedListingLabel: "Local traders"}});
    assert.equal("integrations" in preview, false);
    assert.deepEqual(browser, {...preview, integrations: {googleMaps: {apiKey: "test-key"}}});
});

test("both readers reject invalid data and require exactly one Google Maps declaration", () => {
    const declarations = [undefined, [], ["other"], ["googleMaps", "googleMaps"]];
    const invalid = declarations.map(requires => ({...traders, integration: {requires}}));
    for (const contract of [...invalid, {...traders, integration: undefined}, {...traders, data: {}}]) {
        assert.throws(() => readPreviewConfig(contract));
        assert.throws(() => readWidgetConfig(contract, runtime));
    }
});

test("the browser rejects missing integrations and invalid Google Maps keys", () => {
    assert.throws(() => readWidgetConfig(traders, undefined));
    assert.throws(() => readWidgetConfig(traders, {integrations: {}}));
    for (const apiKey of [undefined, "", "  ", 42]) {
        assert.throws(() => readWidgetConfig(traders, {integrations: {googleMaps: {apiKey}}}));
    }
});
