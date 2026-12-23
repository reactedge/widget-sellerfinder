import { Widget } from "../dist/npm/index.js";
import { WidgetComponent } from "../dist/npm/ssr.js";

declare const container: HTMLElement;
declare const contract: unknown;
const googleMaps = { apiKey: "test-key", placeId: "unused" };
const directoryApi = { url: "/api/members?directory=tradehome" };

WidgetComponent({ contract });
Widget({ container, contract, runtime: { integrations: { googleMaps, directoryApi, unrelated: {} } } });
// @ts-expect-error The browser requires the directory endpoint even when Maps is configured.
Widget({ container, contract, runtime: { integrations: { googleMaps } } });
