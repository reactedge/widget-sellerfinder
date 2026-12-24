import assert from "node:assert/strict";
import {IncomingMessage} from "node:http";
import {Socket} from "node:net";
import test from "node:test";
import config from "../vite.directory.config.ts";

function proxyFor(url: string) {
    return Object.entries(config.server?.proxy ?? {}).find(([pattern]) => new RegExp(pattern).test(url))?.[1];
}

test("the local directory proxy forwards only public member reads without browser credentials", async () => {
    for (const directory of ["artmosaic", "tradehome", "tutors"]) {
        const url = `/api/members?directory=${directory}`;
        const proxy = proxyFor(url);
        assert.ok(proxy && typeof proxy === "object" && proxy.bypass);
        assert.equal(proxy.target, "http://127.0.0.1:8100");
        assert.equal(proxy.rewrite?.(url), `/members?directory=${directory}`);

        const request = new IncomingMessage(new Socket());
        request.url = url;
        request.method = "GET";
        request.headers = {authorization: "Bearer example", cookie: "session=example"};
        assert.equal(await proxy.bypass(request, undefined, proxy), undefined);
        assert.deepEqual(request.headers, {accept: "application/json"});
        for (const method of ["POST", "PATCH", "DELETE"]) {
            request.method = method;
            assert.equal(await proxy.bypass(request, undefined, proxy), false);
        }
    }
    assert.equal(proxyFor("/api/members/private?directory=artmosaic"), undefined);
    assert.equal(proxyFor("/api/members?directory=unknown"), undefined);
});
