import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { Widget } from "../dist/npm/index.js";

assert.equal(typeof Widget, "function");
const [pack] = JSON.parse(execFileSync(process.execPath, [
  process.env.npm_execpath, "pack", "./dist/npm", "--dry-run", "--json", "--ignore-scripts",
], { encoding: "utf8" }));
assert.deepEqual(pack.files.map(file => file.path).sort(), [
  "README.md", "index.js", "package.json",
]);

