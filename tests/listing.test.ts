import assert from "node:assert/strict";
import test from "node:test";
import sellers from "../public/default.json" with {type: "json"};
import traders from "../public/tradesman.json" with {type: "json"};
import {readPreviewConfig, readWidgetConfig} from "../src/bootstrap/config/Config.ts";
import {parseConfig} from "../src/bootstrap/config/ConfigSchema.ts";

test("a visible listing without a toggle label stays expanded in preview and browser configuration", () => {
    const data = {...sellers.data, showListing: true};
    const contract = {...sellers, data};
    const runtime = {integrations: {directoryApi: {url: "/members?directory=artmosaic"}, googleMaps: {apiKey: "test-key"}}};
    assert.deepEqual(readPreviewConfig(contract).data, data);
    assert.deepEqual(readWidgetConfig(contract, runtime).data, data);
});

test("a visible listing rejects a blank toggle label when supplied", () => {
    assert.equal(parseConfig(traders).data.showListing, true);
    for (const collapsedListingLabel of ["", "  "]) {
        const data = {...traders.data, collapsedListingLabel};
        assert.throws(() => parseConfig({...traders, data}), /collapsedListingLabel/);
    }
});

test("a hidden listing needs no label", () => {
    const data = {...traders.data, showListing: false, collapsedListingLabel: undefined};
    assert.equal(parseConfig({...traders, data}).data.showListing, false);
});
