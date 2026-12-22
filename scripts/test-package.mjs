import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { checkNpmPackage } from "../../../packages/widget-build/shared-resources/widget-preset/testNpmPackage.mjs";
import { Widget } from "../dist/npm/index.js";
import { WidgetComponent as Preview } from "../dist/npm/ssr.js";
import sellers from "../public/default.json" with {type: "json"};

const id = checkNpmPackage({ css: false });
assert.equal(typeof Widget, "function");

const props = {label:"Teachers",data:{collapsedListingLabel:"Results",sellers:[{id:"1",name:"Lee",category:"French",description:"Languages"}]}};
const html = renderToStaticMarkup(createElement(Preview, props));
assert.match(html, /Lee/);
assert.ok(html.includes(`reactedge-${id}`));

const renderPreview = contract => renderToStaticMarkup(createElement(Preview, {contract}));
const translated = renderPreview({...sellers, translations: {"Loading map…": "Chargement de la carte…"}});
assert.match(translated, /role="status"/);
assert.match(translated, /Chargement de la carte…/);
assert.doesNotMatch(translated, /<script|apiKey|maps\.googleapis\.com/);
assert.match(renderPreview({...sellers, translations: {"Map unavailable": "Carte indisponible"}}), /Loading map…/);
assert.throws(() => renderPreview({...sellers, integration: {requires: []}}), /requires/);
