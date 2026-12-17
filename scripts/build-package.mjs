import { createHash } from "node:crypto";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";
import pkg from "../package.json" with { type: "json" };

// Reuse the adapter's ESM preset without cleaning the active store release.
const out = "dist/npm";
await build({
  configFile: "vite.npm.config.ts",
  publicDir: false,
  build: { outDir: out, emptyOutDir: true },
});

const manifest = JSON.parse(await readFile(out + "/widget-sellerfinder.manifest.json", "utf8"));
const js = await readFile(out + "/index.js");
if (
  manifest.widget !== "sellerfinder" || manifest.version !== pkg.version ||
  manifest.filename !== "index.js" || manifest.cssFilename !== undefined ||
  manifest.hash !== "sha256-" + createHash("sha256").update(js).digest("base64") ||
  !js.length
) {
  throw new Error("Seller Finder package assets do not match the release manifest");
}

// Keep the preview independent of the client entry and browser integrations.
await build({
  configFile: false,
  publicDir: false,
  build: {
    outDir: out,
    emptyOutDir: false,
    lib: { entry: "api/ssr.tsx", formats: ["es"], fileName: () => "ssr.js" },
    rollupOptions: { external: ["react", "react/jsx-runtime"] },
  },
});
await copyFile("api/ssr.d.ts", out + "/ssr.d.ts");

const metadata = {
  name: "@reactedge/sellerfinder",
  version: pkg.version,
  description: "ReactEdge Seller Finder for the Next.js adapter",
  repository: { type: "git", url: "git+https://github.com/reactedge/widget-sellerfinder.git" },
  type: "module",
  files: ["ssr.js", "ssr.d.ts", "index.js"],
  exports: { "./ssr": { types: "./ssr.d.ts", default: "./ssr.js" }, ".": "./index.js" },
  publishConfig: { access: "public" },
  peerDependencies: pkg.peerDependencies,
};

await copyFile("scripts/npm-readme.md", out + "/README.md");
await writeFile(out + "/package.json", JSON.stringify(metadata, null, 2) + "\n");
