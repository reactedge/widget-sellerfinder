import {defineConfig, mergeConfig, type UserConfig} from "vite";
import base from "./vite.config.ts";

const config: UserConfig = mergeConfig(base, defineConfig({
  server: {
    proxy: {
      "^/api/members[?]directory=(artmosaic|tradehome|tutors)$": {
        target: "http://127.0.0.1:8100",
        changeOrigin: true,
        rewrite: path => path.slice("/api".length),
        bypass(request) {
          if (request.method !== "GET") return false;
          // The private directory reader needs no browser credentials.
          request.headers = {accept: "application/json"};
        },
      },
    },
  },
}));

export default config;
