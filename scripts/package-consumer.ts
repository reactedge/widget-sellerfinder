import { Widget } from "../dist/npm/index.js";
import { WidgetComponent } from "../dist/npm/ssr.js";

declare const container: HTMLElement;
declare const contract: unknown;
declare const runtime: unknown;

WidgetComponent({ contract });
Widget({ container, contract, runtime });
