import { WidgetComponent as Preview } from "../dist/npm/ssr.js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { Widget } from "../dist/npm/index.js";

assert.equal(typeof Widget, "function");
const [pack] = JSON.parse(execFileSync(process.execPath, [
  process.env.npm_execpath, "pack", "./dist/npm", "--dry-run", "--json", "--ignore-scripts",
], { encoding: "utf8" }));
assert.deepEqual(pack.files.map(file => file.path).sort(), [
  "README.md", "index.js", "package.json", "ssr.d.ts", "ssr.js",
]);

const props = {label:"Teachers",data:{collapsedListingLabel:"Results",sellers:[{id:"1",name:"Lee",category:"French",description:"Languages"}]}};
const html = renderToStaticMarkup(createElement(Preview, props));
assert.match(html, /Lee/);
