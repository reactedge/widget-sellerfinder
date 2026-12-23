import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { checkNpmPackage } from "../../../packages/widget-build/shared-resources/widget-preset/testNpmPackage.mjs";
import { Widget } from "../dist/npm/index.js";
import { WidgetComponent as Preview } from "../dist/npm/ssr.js";
import sellers from "../public/default.json" with {type: "json"};

checkNpmPackage({ css: false });
assert.equal(typeof Widget, "function");
assert.match(readFileSync("dist/npm/index.js", "utf8"), /directoryApi/);
assert.match(readFileSync("dist/npm/README.md", "utf8"), /runtime\.integrations\.directoryApi\.url/);
execFileSync("tsc", ["--strict", "--noEmit", "--module", "NodeNext", "--target", "ES2022",
  "scripts/package-consumer.ts"], { stdio: "inherit" });

assert.throws(() => renderToStaticMarkup(createElement(Preview, {
  data: {collapsedListingLabel: "Results", sellers: []},
  label: "Teachers",
})), /invalid_type/);

const renderPreview = contract => renderToStaticMarkup(createElement(Preview, {contract}));
const translated = renderPreview({...sellers, translations: {"Loading map…": "Chargement de la carte…"}});
assert.match(translated, /role="status"/);
assert.match(translated, /Chargement de la carte…/);
assert.doesNotMatch(translated, /<script|apiKey|maps\.googleapis\.com/);
assert.match(renderPreview({...sellers, translations: {"Map unavailable": "Carte indisponible"}}), /Loading map…/);
assert.throws(() => renderPreview({...sellers, integration: {requires: []}}), /requires/);
