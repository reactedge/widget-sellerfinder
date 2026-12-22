import assert from "node:assert/strict";
import test from "node:test";
import tutors from "../public/frenchtutor.json" with {type: "json"};
import sellers from "../public/default.json" with {type: "json"};
import {renderHtml} from "../src/bootstrap/ssr/render.tsx";

test("SSR renders the tutor loading status without a browser or Maps runtime", () => {
    const html = renderHtml(tutors);
    assert.match(html, /role="status"/);
    assert.match(html, /<svg [^>]*aria-hidden="true"/);
    assert.match(html, /Loading tutor map…/);
    assert.match(html, /prefers-reduced-motion/);
    assert.doesNotMatch(html, /<script|apiKey|maps.googleapis.com/);
});

test("SSR uses neutral wording by default and escapes translated text", () => {
    assert.match(renderHtml(sellers), /Loading map…/);
    assert.match(renderHtml({...sellers, translations: {"Map unavailable": "Carte indisponible"}}), /Loading map…/);
    const translations = {"Loading map…": "<b>Loading</b>"};
    assert.match(renderHtml({...sellers, translations}), /&lt;b&gt;Loading&lt;\/b&gt;/);
});
