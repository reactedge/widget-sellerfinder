import assert from "node:assert/strict";
import test from "node:test";
import tutors from "../public/frenchtutor.json" with {type: "json"};
import traders from "../public/tradesman.json" with {type: "json"};
import {readPreviewConfig, readWidgetConfig} from "../src/bootstrap/config/Config.ts";

const directoryApi = {url: "/api/members?directory=tradehome"};
const runtime = {integrations: {directoryApi, googleMaps: {apiKey: " test-key ", placeId: "unused"}, unrelated: {}}};

test("preview and browser preserve the normalised contract and only the browser receives integrations", () => {
    const data = {...traders.data, collapsedListingLabel: "  Local traders  "};
    const contract = {...traders, data};
    const preview = readPreviewConfig(contract);
    const browser = readWidgetConfig(contract, runtime);
    assert.ok(Object.isFrozen(preview) && Object.isFrozen(browser));
    assert.deepEqual(preview, {...contract, data: {...data, collapsedListingLabel: "Local traders"}});
    assert.equal("integrations" in preview, false);
    assert.deepEqual(browser, {...preview, integrations: {directoryApi, googleMaps: {apiKey: "test-key"}}});
});

test("the tutor preset selects tutors without changing the configured host, path or other parameters", () => {
    assert.equal(readPreviewConfig(tutors).data.directory, "tutors");
    for (const base of ["/api/members", "https://example.test:8100/members"]) {
        for (const query of ["", "?directory=tradehome", "?directory=artmosaic&directory=tradehome"]) {
            const url = base + query + (query ? "&" : "?") + "lang=fr";
            const integrations = {...runtime.integrations, directoryApi: {url}};
            const resolved = readWidgetConfig(tutors, {integrations});
            const params = new URL(resolved.integrations.directoryApi.url, "https://example.test").searchParams;
            assert.equal(resolved.integrations.directoryApi.url.split("?")[0], base);
            assert.deepEqual(params.getAll("directory"), ["tutors"]);
            assert.equal(params.get("lang"), "fr");
            assert.equal(readWidgetConfig(traders, {integrations}).integrations.directoryApi.url, url);
        }
    }
});

test("both readers reject invalid directory selections", () => {
    for (const directory of ["", "unknown", "tutors&extra=1", 42, null]) {
        const contract = {...tutors, data: {...tutors.data, directory}};
        assert.throws(() => readPreviewConfig(contract), /directory/);
        assert.throws(() => readWidgetConfig(contract, runtime), /directory/);
    }
});

test("both readers reject invalid data and require both Maps and directory declarations", () => {
    const declarations = [undefined, [], ["other"], ["googleMaps"], ["directoryApi"],
        ["googleMaps", "googleMaps"], ["directoryApi", "directoryApi"]];
    const invalid = declarations.map(requires => ({...traders, integration: {requires}}));
    for (const contract of [...invalid, {...traders, data: {...traders.data, sellers: []}}, {...traders, integration: undefined}, {...traders, data: {}}]) {
        assert.throws(() => readPreviewConfig(contract));
        assert.throws(() => readWidgetConfig(contract, runtime));
    }
});

test("the browser rejects missing integrations and invalid Google Maps keys", () => {
    assert.throws(() => readWidgetConfig(traders, undefined));
    assert.throws(() => readWidgetConfig(traders, {integrations: {}}));
    for (const apiKey of [undefined, "", "  ", 42]) {
        assert.throws(() => readWidgetConfig(traders, {integrations: {directoryApi, googleMaps: {apiKey}}}));
    }
});

test("the browser requires a public directory endpoint, accepting relative paths and full HTTP(S) URLs", () => {
    const googleMaps = {apiKey: "test-only"};
    const read = (url: unknown) => readWidgetConfig(traders, {integrations: {googleMaps, directoryApi: {url}}});
    assert.throws(() => readWidgetConfig(traders, {integrations: {googleMaps}}));
    for (const url of [undefined, "", " ", "members", "//host/members", "http:///", "javascript:alert(0)",
        "https://user:pass@host/", "/\\host", "/members#fragment", "/not public"]) {
        assert.throws(() => read(url), /url/);
    }
    for (const url of [directoryApi.url, "http://localhost:8000/members?directory=tradehome", "https://site.test/members"]) {
        assert.equal(read(url).integrations.directoryApi.url, url);
    }
});
