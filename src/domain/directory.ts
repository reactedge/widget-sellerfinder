import {z} from "zod";
import type {SellerWithDistance} from "./seller.types.ts";

const directorySchema = z.array(z.object({
    id: z.string().trim().min(1).regex(/^[^|]+$/),
    name: z.string().trim().min(1),
    category: z.string().trim().min(1),
    categories: z.array(z.string().trim()).default([]),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    description: z.string().default(""),
    website: z.httpUrl().nullish().transform(value => value ?? undefined),
    rating: z.number().min(0).max(5).optional()
})).refine(rows => new Set(rows.map(row => row.id)).size === rows.length, "Duplicate member ID");

export async function fetchSellers(url: string, signal: AbortSignal): Promise<SellerWithDistance[]> {
    const response = await fetch(url, {
        credentials: "omit",
        headers: {Accept: "application/json"},
        signal
    });
    if (!response.ok) throw new Error(`Directory request failed (${response.status})`);
    const sellers = directorySchema.parse(await response.json());
    return sellers.map(seller => ({...seller, distance: null}));
}
