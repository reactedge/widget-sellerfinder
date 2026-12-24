# Seller Finder local development

Run the directory API on `127.0.0.1:8100` with an empty `SERVICE_PREFIX`.
In the untracked `public/reactedge-runtime.json`, keep the public Google Maps
key and set `integrations.directoryApi.url` to `/api/members?directory=artmosaic`,
`/api/members?directory=tradehome`, or `/api/members?directory=tutors`.

Run `npm run dev`. Vite forwards these same-origin GET requests to the private
`/members` route. Deployed hosts must provide their own public directory URL
or same-origin proxy.
