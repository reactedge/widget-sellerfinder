import assert from "node:assert/strict";
import test from "node:test";
import {fetchSellers} from "../src/domain/directory.ts";

const endpoint = "/api/members?directory=artmosaic";
const member = {id: "artist", name: "Gallery", category: "Painting", lat: 50.72, lng: -2.93};

test("fetches the configured directory and normalises optional member fields for local search", async t => {
    const {signal} = new AbortController();
    t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
        assert.equal(url, endpoint);
        assert.equal(options.signal, signal);
        assert.equal(options.credentials, "omit");
        return Response.json([{...member, website: null}]);
    });
    assert.deepEqual(await fetchSellers(endpoint, signal), [
        {...member, categories: [], website: undefined, description: "", distance: null},
    ]);
});

test("rejects unsuccessful requests and malformed directories before displaying any results", async t => {
    const {signal} = new AbortController();
    for (const response of [
        Response.json([], {status: 503}), new Response("bad json"), Response.json({members: []}),
        Response.json([member, member]), Response.json([{...member, lat: 91}]),
        Response.json([{...member, name: " "}]), Response.json([{...member, website: "javascript:alert(0)"}]),
    ]) {
        const request = t.mock.method(globalThis, "fetch", async () => response);
        await assert.rejects(fetchSellers(endpoint, signal));
        request.mock.restore();
    }
});
