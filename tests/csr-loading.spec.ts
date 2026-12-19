import {expect, test} from "@playwright/test";

test("Seller Finder replaces the server loading message when Google Maps is already available", async ({page}) => {
    await page.route("**/reactedge-runtime.json", route => route.fulfill({
        json: {integrations: {googleMaps: {apiKey: "test-only"}}},
    }));
    await page.route("https://maps.googleapis.com/**", route => route.abort());
    await page.addInitScript(() => {
        Object.assign(window, {google: {maps: {
            Map: class {
                setCenter() {} setZoom() {} setOptions() {}
            },
            Marker: class {
                setMap() {} setPosition() {} setOptions() {}
            },
            event: {addListener() {}, removeListener() {}},
        }}});
    });
    await page.route("**/?reactedge_debug=eager", async route => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
            "</sellerfinder-widget>",
            '<section class="sellerFinderLoading" role="status">Loading map…</section></sellerfinder-widget>'
        );
        await route.fulfill({response, body});
    });

    await page.goto("/?reactedge_debug=eager");
    const widget = page.locator("sellerfinder-widget");
    await expect(widget.locator(".sellerMap__title")).toBeVisible();
    await expect(widget.locator(".sellerFinderLoading")).toHaveCount(0);
});
