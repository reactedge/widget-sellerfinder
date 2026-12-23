import {mergeConfig} from "vite";
import config from "./vite.config.ts";

export default mergeConfig(config, {
  server: {
    proxy: {
      "^/api/members(?:\\?|$)": {
        target: process.env.MEMBER_API_ORIGIN || "http://127.0.0.1:8100",
        changeOrigin: true,
        rewrite: (path: string) => path.replace(/^\/api/, ""),
      },
    },
  },
});
