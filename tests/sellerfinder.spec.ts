import { expect, test } from "@playwright/test";
import tutors from "../public/frenchtutor.json" with { type: "json" };
import sellers from "../public/default.json" with { type: "json" };

for (const contract of [tutors, sellers]) {
    const isTutorList = contract === tutors;
    test(isTutorList ? "tutor cards start collapsed and toggle" : "seller cards stay visible", async ({ page }) => {
        await page.route(/\/(default|frenchtutor)\.json/, route => route.fulfill({ json: contract }));
        await page.route("**/reactedge-runtime.json", route => route.fulfill({
            json: { integrations: { googleMaps: { apiKey: "test-only" } } },
        }));
        await page.route("https://maps.googleapis.com/**", route => route.abort());
        await page.goto("/?reactedge_debug=eager");
        const widget = page.locator("sellerfinder-widget");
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
