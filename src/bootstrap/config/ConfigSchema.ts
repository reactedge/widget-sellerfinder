import { z } from "zod";
import {mapThemeTypes} from "../../domain/seller.types.ts";

export const WidgetConfigSchema = z.object({
    data: z.object({
        mapTheme: z.enum(mapThemeTypes).optional(),
        markerColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Expected a hex color such as #8B304A").optional(),
        collapsedListingLabel: z.string().trim().min(1).optional(),
        sellers: z.array(
            z.object({
                id: z.string(),
                name: z.string().min(1),
                category: z.string(),
                lat: z.number(),
                lng: z.number(),
                description: z.string(),
                website: z.url(),
                rating: z.number().min(0).max(5)
            }).strict()
        ),

        defaultCenter: z.object({
            lat: z.number(),
            lng: z.number()
        }).strict(),

        zoom: z.number().int().positive(),

        country: z.string().length(2)
    }).strict(),

    translations: z.record(z.string(), z.string()).optional(),
    integration: z.object({
        requires: z.array(z.enum(["googleMaps"]))
    }).strict()
}).strict();

export type SchemaWidgetConfig = z.infer<typeof WidgetConfigSchema>;

export function parseConfig(input: unknown): SchemaWidgetConfig {
    return WidgetConfigSchema.parse(input);
}