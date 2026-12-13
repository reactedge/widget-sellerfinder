import { expect, test, type Page } from "@playwright/test";
import tutors from "../public/frenchtutor.json" with { type: "json" };
import sellers from "../public/default.json" with { type: "json" };

async function openWidget(page: Page, contract: typeof tutors | typeof sellers) {
    await page.route(/\/(default|frenchtutor)\.json/, route => route.fulfill({ json: contract }));
    await page.route("**/reactedge-runtime.json", route => route.fulfill({
        json: { integrations: { googleMaps: { apiKey: "test-only" } } },
    }));
    await page.route("https://maps.googleapis.com/**", route => route.fulfill({
        contentType: "application/javascript",
        body: `window.google = { maps: {
            Map: class { setCenter() {} setZoom() {} },
            Marker: class { setMap() {} setPosition() {} },
            event: { addListener() {}, removeListener() {} }
        }};
        window.initMap();`,
    }));
    await page.goto("/?reactedge_debug=eager");
    return page.locator("sellerfinder-widget");
}

for (const contract of [tutors, sellers]) {
    const isTutorList = contract === tutors;
    test(isTutorList ? "tutor cards start collapsed and toggle" : "seller cards stay visible", async ({ page }) => {
        const widget = await openWidget(page, contract);
        const label = isTutorList ? "Tutors" : "sellers";
        await expect(widget.locator(".sellerMap__title")).toHaveText(`${contract.data.sellers.length} ${label} found`);
        const cards = widget.locator("[data-seller-card]");
        await expect(cards).toHaveCount(contract.data.sellers.length);
        await expect(widget.getByRole("button", { name: "Search" })).toBeVisible();

        if (isTutorList) {
            const toggle = widget.locator("summary");
            await expect(toggle).toHaveText(`Tutor list (${tutors.data.sellers.length})`);
            await expect(cards.first()).toBeHidden();
            await toggle.click();
            await expect(cards.first()).toBeVisible();
            await toggle.press("Enter");
            await expect(cards.first()).toBeHidden();
        } else {
            await expect(cards.first()).toBeVisible();
        }
    });
}

for (const count of [0, 1]) {
    test(`tutor wording with ${count} results`, async ({ page }) => {
        const data = { ...tutors.data, sellers: tutors.data.sellers.slice(0, count) };
        const widget = await openWidget(page, { ...tutors, data });
        await expect(widget.locator(".sellerMap__title")).toHaveText(count ? "1 Tutor found" : "0 Tutors found");
        if (!count) {
            await widget.locator("summary").click();
            await expect(widget.locator(".sellerResults__empty")).toHaveText("No Tutors found within the selected distance.");
        }
    });
}
