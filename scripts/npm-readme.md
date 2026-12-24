# @reactedge/sellerfinder

Seller Finder loads sellers from the directory API in the browser. Set
`runtime.integrations.directoryApi.url` to the public members endpoint and
`runtime.integrations.googleMaps.apiKey` to your browser Maps key.
See the [runtime example](#migrating-sellers-to-the-directory-api).

The published 2.0.0 package uses embedded sellers. These instructions apply to the directory API build. The host supplies React and React DOM.
Install the local tarball with `npm install ./reactedge-sellerfinder-<version>.tgz`, replacing `<version>` with the version printed by `npm pack`.

## Server preview

```tsx
import { WidgetComponent } from "@reactedge/sellerfinder/ssr";

<WidgetComponent contract={contract} />
```

Pass the full public Seller Finder contract, including `integration.requires: ["googleMaps", "directoryApi"]`. The preview renders the translated loading status without a Maps key or directory request.
Use the package component for initial HTML and retain the existing client handoff.

## Existing adapter installations

Use the directory API build in a React 19 Next.js app using
the ReactEdge adapter. The app supplies React and React DOM. The adapter
calls the named `Widget` export. Keep the store manifest and runtime settings
outside the package.

Styles are embedded in the shadow root. This client entry requires both
`googleMaps.apiKey` and `directoryApi.url` under `runtime.integrations`. The platform workspace supplies @react-google-maps/api at build time.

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

## Migrating sellers to the directory API

Remove `data.sellers` from the contract and declare both integrations as shown above.
Configure the full public GET endpoint for the store in the browser runtime. For example, a store that proxies
`/api/members` to the Python service's `/members` route can use

```json
{
  "integrations": {
    "googleMaps": {"apiKey": "YOUR_PUBLIC_MAPS_KEY"},
    "directoryApi": {"url": "/api/members?directory=tradehome"}
  }
}
```

The host supplies the public endpoint. Set the optional contract field `data.directory`
to `artmosaic`, `tradehome`, or `tutors` to override the runtime directory.
The French tutor preset uses `tutors`, so the example above requests `/api/members?directory=tutors`.
Other query parameters are preserved. Omit the field to use the runtime URL unchanged.

An absolute HTTP(S)
URL also works when the service allows cross-origin requests. Keep private credentials on the proxy.
The endpoint returns a JSON array with `id`, `name`, `category`, `lat`, `lng`, and optional
`categories`, `description`, `website` and `rating`. Searches filter those members locally.
An empty array shows an empty directory message. A failed request or invalid response offers a retry.

If you use a relative endpoint, configure the proxy on the host serving the widget.

## Migrating the SSR preview

Replace the former `{ data, label }` props with `{ contract }`. The preview no longer renders a static seller list. If the page needs seller cards in its initial HTML, render that listing separately.

## Typed imports

Use the named `Widget` export from `@reactedge/sellerfinder` for mounting and `WidgetComponent` from `@reactedge/sellerfinder/ssr` for the preview. Both entries include TypeScript declarations. Build from the platform checkout with the shared npm package preset.
