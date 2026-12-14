import assert from "node:assert/strict";
import test from "node:test";
import traders from "../public/tradesman.json" with {type: "json"};
import {parseConfig} from "../src/bootstrap/config/ConfigSchema.ts";

test("a visible listing requires a nonblank label", () => {
    assert.equal(parseConfig(traders).data.showListing, true);
    for (const collapsedListingLabel of [undefined, "  "]) {
        const data = {...traders.data, collapsedListingLabel};
        assert.throws(() => parseConfig({...traders, data}), /collapsedListingLabel/);
    }
});

test("a hidden listing needs no label", () => {
    const data = {...traders.data, showListing: false, collapsedListingLabel: undefined};
    assert.equal(parseConfig({...traders, data}).data.showListing, false);
});
