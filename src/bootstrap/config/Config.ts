import type {WidgetActivity} from "@reactedge/framework/activity";
import {parseConfig, type SchemaWidgetConfig} from "./ConfigSchema.ts";
import {parseRuntimeConfig, type SchemaRuntimeConfig} from "./ConfigSchemaRuntime.ts";

export const WIDGET_ID = 'sellerfinder';

export type RawWidgetConfig = SchemaWidgetConfig;
export type PreviewWidgetConfig = Readonly<SchemaWidgetConfig & {integrations?: never}>;
export type ResolvedWidgetConfig = Readonly<SchemaWidgetConfig & SchemaRuntimeConfig>;
export type WidgetConfig = ResolvedWidgetConfig;

export function readPreviewConfig(contract: unknown): PreviewWidgetConfig {
    return Object.freeze(parseConfig(contract));
}

export function resolveConfig(widget: RawWidgetConfig, runtime: SchemaRuntimeConfig): ResolvedWidgetConfig {
    return Object.freeze({...widget, integrations: runtime.integrations});
}

export function readWidgetConfig(
    contract: unknown,
    runtime: unknown,
    activity?: WidgetActivity
): ResolvedWidgetConfig {
    try {
        const widget = parseConfig(contract);
        const resolved = resolveConfig(widget, parseRuntimeConfig(runtime));
        activity?.log('bootstrap', 'Config resolved', widget);
        return resolved;
    } catch (error) {
        activity?.log('bootstrap', 'Invalid widget contract or runtime', undefined, 'error');
        throw error;
    }
}
