# Seller Finder local development

Set these values in the directory API's local `.env`. Leave `SERVICE_PREFIX`
empty and use the exact browser origin without a trailing slash.

```dotenv
SERVICE_PREFIX=
CONTACT_ALLOWED_ORIGINS=http://localhost:5173
```

Restart the API on `127.0.0.1:8100`. In the Seller Finder directory, copy the
example if you don't already have a runtime file.

```sh
cp -n reactedge-runtime.example.json public/reactedge-runtime.json
```

In the untracked `public/reactedge-runtime.json`, replace the placeholder with
your public Google Maps browser key and check that `integrations.directoryApi.url`
matches the example. Run `npm run dev` and open <http://localhost:5173>.

The default and tradesman presets use the runtime URL unchanged.
The French tutor preset sets `data.directory` to `tutors`, so a runtime URL of
`/members?directory=tradehome` becomes `/members?directory=tutors`.
The host provides the endpoint and any required proxy. Vite does not proxy API calls.
