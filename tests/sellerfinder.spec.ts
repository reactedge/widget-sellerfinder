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
            Map: class {
                constructor(element, options) { document.body.dataset.map = JSON.stringify(options ?? {}); }
                setCenter() {} setZoom() {} setOptions() {}
            },
            Marker: class {
                constructor(options) { document.body.dataset.icon = options.icon ?? "default"; }
                setMap() {} setPosition() {} setOptions() {}
            },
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

        const map = widget.locator(".sellerMap__canvas");
        await expect(map).toHaveCSS("height", "400px");
        if (isTutorList) {
            const toggle = widget.locator("summary");
            await expect(toggle).toHaveText(`Tutor list (${tutors.data.sellers.length})`);
            await expect(cards.first()).toBeHidden();
            await toggle.click();
            await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(133);
            await expect(map).toHaveCSS("height", "400px");
            await expect(cards.first()).toBeInViewport();
            await expect(cards.first()).toBeVisible();
            await toggle.press("Enter");
            await expect(map).toHaveCSS("height", "400px");
            await expect(cards.first()).toBeHidden();
        } else {
            await expect(cards.first()).toBeVisible();
        }
    });
}

test("opening the tutor list scrolls its containing panel without moving the page", async ({page}) => {
    await page.emulateMedia({reducedMotion: "reduce"});
    const widget = await openWidget(page, tutors);
    await expect(widget.locator(".sellerMap__canvas")).toBeVisible();
    await widget.evaluate(host => {
        const panel = document.createElement("section");
        panel.style.cssText = "height: 560px; overflow-y: auto";
        host.before(panel);
        panel.append(host);
    });
    const panel = page.locator("body > section");
    const toggle = widget.locator("summary");
    await toggle.press("Enter");
    await expect.poll(() => panel.evaluate(el => Math.round(el.scrollTop))).toBe(133);
    await expect(widget.locator("[data-seller-card]").first()).toBeInViewport();
    await expect(widget.locator(".sellerMap__canvas")).toHaveCSS("height", "400px");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await toggle.click();
    await expect.poll(() => panel.evaluate(el => el.scrollTop)).toBe(0);
});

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

test("the Café contract styles the base map and markers", async ({page}) => {
    await openWidget(page, tutors);
    const body = page.locator("body");
    await expect(body).toHaveAttribute("data-icon", /^data:image\/svg/);
    const options = JSON.parse((await body.getAttribute("data-map")) ?? "{}");
    expect(options.styles).toContainEqual({
        featureType: "water", elementType: "geometry", stylers: [{ color: "#C9DDE5" }],
    });
    expect(options.mapTypeControl).toBe(false);
    await expect(page.locator(".sellerMap__title")).toHaveCSS("color", "rgb(35, 63, 120)");
});

test("the default seller contract keeps the standard map and markers", async ({page}) => {
    await openWidget(page, sellers);
    await expect(page.locator("body")).toHaveAttribute("data-icon", "default");
    await expect(page.locator("body")).toHaveAttribute("data-map", "{}");
});

test("the selected map theme supplies the pin color", async ({page}) => {
    const data = {...sellers.data, mapTheme: "cafe"};
    await openWidget(page, {...sellers, data});
    await expect(page.locator("body")).toHaveAttribute("data-icon", /fill%3D%22%238B304A%22/);
});
