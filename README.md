# Seller Finder local development

Run `npm run dev` with a public Google Maps key and a browser-accessible
`integrations.directoryApi.url` in the untracked `public/reactedge-runtime.json`.
Use an absolute HTTP(S) URL that allows requests from the development origin
or a root-relative endpoint served by your host. Vite does not proxy API calls.

The default and tradesman presets use the runtime URL unchanged.
The French tutor preset sets `data.directory` to `tutors`, so a runtime URL of
`/api/members?directory=tradehome` becomes `/api/members?directory=tutors`.
The host provides the endpoint and any required proxy.
