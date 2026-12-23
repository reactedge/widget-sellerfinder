import {z} from "zod";

function isPublicEndpoint(value: string) {
    if (!/^(?:https?:\/\/[^/]|\/(?!\/))/i.test(value) || /[\\\s'#]/.test(value)) return false;
    try {
        const url = new URL(value, "https://example.org");
        return !url.username && !url.password;
    } catch {
        return false;
    }
}

export const SchemaRuntimeConfig = z.object({
    integrations: z.object({
        directoryApi: z.object({
            url: z.string().trim().refine(isPublicEndpoint, "Expected a public HTTP(S) URL or root-relative path"),
        }),
        googleMaps: z.object({
            apiKey: z.string().trim().min(1),
        })
    })
});

export type SchemaRuntimeConfig = z.infer<typeof SchemaRuntimeConfig>;

export function parseRuntimeConfig(input: unknown): SchemaRuntimeConfig {
    return SchemaRuntimeConfig.parse(input);
}
