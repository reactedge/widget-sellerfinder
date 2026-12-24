import { z } from "zod";
import {mapThemeTypes} from "../../domain/seller.types.ts";

export const WidgetConfigSchema = z.object({
    data: z.object({
        directory: z.enum(["artmosaic", "tradehome", "tutors"]).optional(),
        mapTheme: z.enum(mapThemeTypes).optional(),
        showListing: z.boolean().optional(),
        collapsedListingLabel: z.string().trim().min(1).optional(),
        defaultCenter: z.object({
            lat: z.number(),
            lng: z.number()
        }).strict(),

        zoom: z.number().int().positive(),

        country: z.string().length(2)
    }).strict(),

    translations: z.record(z.string(), z.string()).optional(),
    integration: z.object({
        requires: z.array(z.enum(["googleMaps", "directoryApi"])).length(2)
            .refine(names => new Set(names).size === 2, "Require both googleMaps and directoryApi")
    }).strict()
}).strict();

export type SchemaWidgetConfig = z.infer<typeof WidgetConfigSchema>;

export function parseConfig(input: unknown): SchemaWidgetConfig {
    return WidgetConfigSchema.parse(input);
}