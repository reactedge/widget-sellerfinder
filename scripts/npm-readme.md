# @reactedge/sellerfinder

Install with `npm install @reactedge/sellerfinder`. The host supplies React and React DOM.

```tsx
import { WidgetComponent } from "@reactedge/sellerfinder/ssr";

<WidgetComponent contract={contract} />
```

Pass the full public Seller Finder contract, including `integration.requires: ["googleMaps"]`. The preview renders the translated loading status without a Maps key.
Use the package component for initial HTML and retain the existing client handoff.

## Existing adapter installations

Install with `pnpm add -E @reactedge/sellerfinder` in a React 19 Next.js app using
the ReactEdge adapter. The app supplies React and React DOM. The adapter
calls the named `Widget` export. Keep the store manifest and runtime settings
outside the package.

Styles are embedded in the shadow root. This client entry requires the
`googleMaps.apiKey` runtime integration. The platform workspace supplies @react-google-maps/api at build time.

For an existing store with a direct index.js entry, run this ESM preparation
step from the frontend before Next.js starts. Use a staging store first.

```js
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
const resolve = createRequire(import.meta.url).resolve;
const store = process.env.STORE_NAME;
if (!store || !/^[a-zA-Z0-9_-]+$/.test(store)) throw new Error("Set STORE_NAME");
const dir = `../reactedge/${store}/release/source/sellerfinder`;
await mkdir(dir, { recursive: true });
await copyFile(resolve("@reactedge/sellerfinder"), dir + "/index.js");
```

From `widgets/sellerfinder` in the platform checkout, run `npm run test:package`
and `npm pack ./dist/npm` to build a local tarball.

## Migrating the SSR preview

Replace the former `{ data, label }` props with `{ contract }`. The preview no longer renders a static seller list. If the page needs seller cards in its initial HTML, render that listing separately.

## Typed imports

Use the named `Widget` export from `@reactedge/sellerfinder` for mounting and `WidgetComponent` from `@reactedge/sellerfinder/ssr` for the preview. Both entries include TypeScript declarations. Build from the platform checkout with the shared npm package preset.
