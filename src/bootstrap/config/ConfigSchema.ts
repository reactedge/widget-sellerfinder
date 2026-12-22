import { z } from "zod";
import {mapThemeTypes} from "../../domain/seller.types.ts";

export const WidgetConfigSchema = z.object({
    data: z.object({
        mapTheme: z.enum(mapThemeTypes).optional(),
        showListing: z.boolean().optional(),
        collapsedListingLabel: z.string().trim().min(1).optional(),
        sellers: z.array(
            z.object({
                id: z.string(),
                name: z.string().min(1),
                category: z.string(),
                categories: z.array(z.string().trim().min(1)).optional(),
                lat: z.number(),
                lng: z.number(),
                description: z.string(),
                website: z.url().optional(),
                rating: z.number().min(0).max(5).optional()
            }).strict()
        ),

        defaultCenter: z.object({
            lat: z.number(),
            lng: z.number()
        }).strict(),

        zoom: z.number().int().positive(),

        country: z.string().length(2)
    }).strict().refine(data => !data.showListing || Boolean(data.collapsedListingLabel), {
        path: ["collapsedListingLabel"],
        message: "A listing label is required when showListing is true."
    }),

    translations: z.record(z.string(), z.string()).optional(),
    integration: z.object({
        requires: z.array(z.literal("googleMaps")).length(1)
    }).strict()
}).strict();

export type SchemaWidgetConfig = z.infer<typeof WidgetConfigSchema>;

export function parseConfig(input: unknown): SchemaWidgetConfig {
    return WidgetConfigSchema.parse(input);
}