import { defineConfig, type Connect, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import pkg from "./package.json" with { type: "json" };
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { manifestPlugin } from "../../packages/widget-build/shared-resources/widget-preset/manifestPlugin.ts";
import { createWidgetBuildDefaults } from "../../packages/widget-build/shared-resources/widget-preset/createReactEdgeConfig.ts";
import { reactEdgeVisualizer } from "../../packages/widget-build/shared-resources/widget-preset/reactEdgeVisualizer.ts";

const isAnalyze = process.env.ANALYZE === "true";
const widgetName = pkg.name.replace(/^widget-/, "");
const widgetDir = dirname(fileURLToPath(import.meta.url));

const serveMembers: Connect.NextHandleFunction = async (req, res, next) => {
  const url = req.url ?? "";
  if (url.split("?")[0] !== "/api/members") return next();
  if (req.method !== "GET") {
    res.writeHead(405, { Allow: "GET" }).end();
    return;
  }
  const directory = /^\/api\/members\?directory=(tradehome|artmosaic)$/.exec(url)?.[1];
  if (!directory) {
    res.writeHead(400).end();
    return;
  }

  try {
    const origin = process.env.MEMBER_API_ORIGIN || "http://127.0.0.1:8100";
    const upstream = await fetch(new URL(`/members?directory=${directory}`, origin), {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    const body = await upstream.text();
    res.writeHead(upstream.status, { "Content-Type": "application/json" }).end(body);
  } catch {
    res.writeHead(502).end();
  }
};

const membersPlugin: Plugin = {
  name: "sellerfinder-dev-members",
  configureServer(server) {
    server.middlewares.use(serveMembers);
  },
};

export default defineConfig({
  resolve: {
    alias: {
      "@reactedge": resolve(
          widgetDir,
          "../../packages/widget-build/shared-resources"
      ),
    },
  },

  plugins: [
    react(),
    membersPlugin,
    reactEdgeVisualizer(isAnalyze),
    manifestPlugin({
      widgetName,
      version: pkg.version,
    }),
  ],

  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },

  build: createWidgetBuildDefaults({
    widgetName,
    version: pkg.version,
    entry: resolve(widgetDir, "api/runtime-shadow-widget.tsx"),
    outDir: resolve(
        widgetDir,
        `../../workspace/release/source/${widgetName}`
    ),
    emitCss: false,
    sourcemap: false
  }),
});
