import { expect, test, type Page } from "@playwright/test";
import tutors from "../public/frenchtutor.json" with { type: "json" };
import sellers from "../public/default.json" with { type: "json" };
import traders from "../public/tradesman.json" with { type: "json" };

async function openWidget(page: Page, contract: typeof tutors | typeof sellers | typeof traders, mapsReady = Promise.resolve()) {
    await page.route(/\/(default|frenchtutor|tradesman)\.json/, route => route.fulfill({ json: contract }));
    await page.route("**/reactedge-runtime.json", route => route.fulfill({
        json: { integrations: { googleMaps: { apiKey: "test-only" } } },
    }));
    await page.route("https://maps.googleapis.com/**", async route => {
        await mapsReady;
        await route.fulfill({
            contentType: "application/javascript",
            body: `window.google = { maps: {
                Map: class {
                    constructor(element, options) { this.element = element; document.body.dataset.map = JSON.stringify(options ?? {}); }
                    setCenter() {} setZoom() {} setOptions() {}
                },
                Marker: class {
                    constructor(options) {
                        document.body.dataset.icon = options.icon ?? "default";
                        if (options.optimized === false) {
                            const pin = document.createElement("span");
                            pin.setAttribute("role", "button");
                            pin.tabIndex = 0;
                            pin.title = options.title ?? "";
                            options.map.element.append(pin);
                        }
                    }
                    setMap() {} setPosition() {} setOptions() {}
                },
                event: { addListener() {}, removeListener() {} }
            }};
            window.initMap();`,
        });
    });
    await page.goto("/?reactedge_debug=eager", {waitUntil: "domcontentloaded"});
    return page.locator("sellerfinder-widget");
}

test("Seller map pins announce seller names and use numbered labels for blank names", async ({page}) => {
    const [first, second] = sellers.data.sellers;
    const data = {...sellers.data, sellers: [first!, {...second!, name: "   "}]};
    const widget = await openWidget(page, {...sellers, data});
    const pins = widget.locator(".sellerMap").getByRole("button");
    await expect(pins.first()).toHaveAccessibleName(first!.name);
    await expect(pins.nth(1)).toHaveAccessibleName("Seller 2");
});

for (const contract of [tutors, sellers]) {
    const isTutorList = contract === tutors;
    test(isTutorList ? "Tutor cards start collapsed and can be expanded and collapsed" : "Seller cards are visible beside the seller search", async ({ page }) => {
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

test("Expanding the tutor list moves the map up and preserves the postcode and radius on return", async ({page}) => {
    const widget = await openWidget(page, tutors);
    const form = widget.locator(".sellerSearchForm");
    const postcode = form.getByRole("textbox");
    const distance = form.getByRole("combobox");
    const toggle = widget.locator("summary");
    const map = widget.locator(".sellerMap");
    await expect(map).toBeVisible();
    await postcode.fill("SW1A 1AA");
    const [radius] = await distance.selectOption({index: 1});
    const bounds = () => map.evaluate((el: HTMLElement) => ({top: el.offsetTop, height: el.offsetHeight}));
    const initial = await bounds();

    await toggle.click();
    await expect(form).toBeHidden();
    const expanded = await bounds();
    expect(expanded.top).toBeLessThan(initial.top);
    expect(expanded.height).toBe(initial.height);

    await toggle.press("Enter");
    await expect(form).toBeVisible();
    await expect(postcode).toHaveValue("SW1A 1AA");
    await expect(distance).toHaveValue(radius!);
    expect(await bounds()).toEqual(initial);
});

test("Tutor postcode search keeps the map and form available after location denial and no matches", async ({page}) => {
    const widget = await openWidget(page, tutors);
    const title = widget.locator(".sellerMap__title");
    await expect(title).toBeVisible();
    await page.evaluate(() => {
        const statuses = ["REQUEST_DENIED", "ZERO_RESULTS", "OK"];
        Object.assign(window.google.maps, {
            Geocoder: class {
                geocode(request: google.maps.GeocoderRequest, done: (results: unknown, status: string) => void) {
                    document.body.dataset.lookup = JSON.stringify(request);
                    const status = statuses.shift()!;
                    const location = {lat: () => 51.5074, lng: () => -0.1278};
                    done(status === "OK" ? [{geometry: {location}}] : null, status);
                }
            },
        });
    });
    const input = widget.getByRole("textbox");
    const submit = widget.getByRole("button", {name: "Search"});
    const alert = widget.getByRole("alert");
    await input.fill("bh154ey");
    await submit.click();
    await expect(alert).toContainText("Postcode search is unavailable");
    await expect(page.locator("body")).toHaveAttribute("data-lookup", JSON.stringify({
        address: "BH15 4EY", componentRestrictions: {country: "gb"},
    }));
    await expect(input).toHaveValue("bh154ey");
    await expect(title).toHaveText(`${tutors.data.sellers.length} Tutors found`);
    await submit.click();
    await expect(alert).toHaveText("Postcode not found");
    await input.fill("SW1A 1AA");
    await submit.click();
    await expect(alert).toHaveCount(0);
    await expect(title).toHaveText("1 Tutor found");
});

for (const count of [0, 1]) {
    test(count ? "A single tutor result uses the singular label" : "An empty tutor search shows a zero count and a distance message", async ({ page }) => {
        const data = { ...tutors.data, sellers: tutors.data.sellers.slice(0, count) };
        const widget = await openWidget(page, { ...tutors, data });
        await expect(widget.locator(".sellerMap__title")).toHaveText(count ? "1 Tutor found" : "0 Tutors found");
        if (!count) {
            await widget.locator("summary").click();
            await expect(widget.locator(".sellerResults__empty")).toHaveText("No Tutors found within the selected distance.");
        }
    });
}

test("The Café tutor theme customises map colours and markers", async ({page}) => {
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

test("The default seller map keeps the standard map style and markers", async ({page}) => {
    await openWidget(page, sellers);
    await expect(page.locator("body")).toHaveAttribute("data-icon", "default");
    await expect(page.locator("body")).toHaveAttribute("data-map", "{}");
});

test("The Café map theme sets the seller pin colour", async ({page}) => {
    const data = {...sellers.data, mapTheme: "cafe"};
    await openWidget(page, {...sellers, data});
    await expect(page.locator("body")).toHaveAttribute("data-icon", /fill%3D%22%238B304A%22/);
});

test("The tutor map loading indicator remains visible until Google Maps loads", async ({page}) => {
    let releaseMaps!: () => void;
    const mapsReady = new Promise<void>(resolve => { releaseMaps = resolve; });
    const widget = await openWidget(page, tutors, mapsReady);
    const loading = widget.getByRole("status").filter({hasText: "Loading tutor map…"});
    await expect(loading.locator("svg")).toBeVisible();
    releaseMaps();
    await expect(widget.locator(".sellerMap__title")).toBeVisible();
    await expect(loading).toHaveCount(0);
});

test("The tradesman map uses orange pins", async ({page}) => {
    await openWidget(page, traders);
    await expect(page.locator("body")).toHaveAttribute("data-icon", /fill%3D%22%23FF782D%22/);
});

test("Visitors can filter traders by speciality alone or within a postcode radius", async ({page}) => {
    expect(traders.data.sellers.every(seller => seller.name.startsWith("Demo "))).toBe(true);
    const widget = await openWidget(page, traders);
    await expect(widget.locator("[data-seller-card]")).toHaveCount(traders.data.sellers.length);
    const links = widget.locator("[data-seller-card] a");
    await expect(links).toHaveCount(traders.data.sellers.length);
    for (const [index, seller] of traders.data.sellers.entries()) {
        await expect(links.nth(index)).toHaveAttribute("href", `https://example.com/#${seller.id}`);
    }
    const speciality = widget.getByRole("combobox", {name: "Business speciality"});
    const submit = widget.getByRole("button", {name: "Search"});
    const cards = widget.locator("[data-seller-card]");
    await speciality.selectOption("Boilers");
    await submit.click();
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText("Demo Plumbing");
    await expect(widget.locator(".sellerMap__title")).toHaveText("1 demo trader found");

    await page.evaluate(() => {
        Object.assign(window.google.maps, {
            Geocoder: class {
                geocode(_: unknown, done: (results: unknown, status: string) => void) {
                    const location = {lat: () => 50.74, lng: () => -1.98};
                    done([{geometry: {location}}], "OK");
                }
            },
        });
    });
    await widget.getByRole("textbox").fill("BH15 4EY");
    await speciality.selectOption("Electricians");
    await submit.click();
    await expect(cards.locator(".sellerCard__title")).toHaveText(["Demo Solar", "Demo Electrical"]);
    await expect(cards.locator(".sellerCard__distance")).toHaveCount(2);

    await speciality.selectOption("");
    await submit.click();
    await expect(cards).toHaveCount(traders.data.sellers.length);
});

test("Expanded speciality filters narrow both trader map pins and cards within search results", async ({page}) => {
    await page.setViewportSize({width: 375, height: 800});
    const widget = await openWidget(page, traders);
    const summary = widget.locator("summary");
    await summary.click();
    const group = widget.getByRole("region", {name: "Filter results by speciality"});
    const boilers = group.getByRole("button", {name: "Boilers"});
    const lighting = group.getByRole("button", {name: "Lighting"});
    await expect(boilers.locator("svg")).toBeVisible();
    await expect(lighting).toBeVisible();
    expect(await group.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);

    await boilers.press("Enter");
    await expect(boilers).toHaveAttribute("aria-pressed", "true");
    await expect(lighting).toHaveCount(0);
    await expect(summary).toHaveText("Demo traders on the map (1)");
    await expect(widget.locator(".sellerMap__title")).toHaveText("1 demo trader found");
    await expect(widget.locator("[data-seller-card]")).toHaveText(/Demo Plumbing/);
    await boilers.press("Space");
    await expect(lighting).toBeVisible();
    await expect(widget.locator("[data-seller-card]")).toHaveCount(traders.data.sellers.length);

    await boilers.click();
    await summary.click();
    await widget.getByRole("combobox", {name: "Business speciality"}).selectOption("Electricians");
    await widget.getByRole("button", {name: "Search", exact: true}).click();
    await summary.click();
    await expect(boilers).toHaveCount(0);
    await expect(lighting).toBeVisible();
    await lighting.click();
    await expect(widget.locator("[data-seller-card]")).toHaveText(/Demo Electrical/);
    await lighting.click();
    await expect(widget.locator("[data-seller-card]")).toHaveCount(2);
    await group.getByRole("button", {name: "Solar panels"}).click();
    await expect(widget.locator("[data-seller-card]")).toHaveText(/Demo Solar/);
    await expect(group.getByRole("button", {name: "Battery storage"})).toBeVisible();
});

test("Hiding trader listings leaves the map and search available without cards or a list toggle", async ({page}) => {
    const data = {...traders.data, showListing: false};
    const widget = await openWidget(page, {...traders, data});
    await expect(widget.locator(".sellerMap__title")).toHaveText(`${data.sellers.length} demo traders found`);
    await expect(widget.getByRole("button", {name: "Search"})).toBeVisible();
    await expect(widget.locator("summary, .sellerListing, [data-seller-card]")).toHaveCount(0);
});

test("Seller Finder publishes and replays search results even when its listing is hidden", async ({page}) => {
    const data = {...traders.data, showListing: false};
    const widget = await openWidget(page, {...traders, data});
    const speciality = widget.getByRole("combobox", {name: "Business speciality"});
    await expect(speciality).toBeVisible();
    await page.evaluate(() => {
        const counts: number[] = [];
        window.addEventListener("reactedge:seller-results", event => {
            counts.push((event as CustomEvent).detail.sellers.length);
            document.body.dataset.counts = counts.join(",");
        });
    });
    const request = () => page.evaluate(() => window.dispatchEvent(new CustomEvent("reactedge:request-seller-results")));
    const submit = widget.getByRole("button", {name: "Search", exact: true});
    await request();
    await speciality.selectOption("Plumbers");
    await submit.click();
    await speciality.selectOption("Electricians");
    await submit.click();
    await request();
    await page.waitForFunction(() => window.google?.maps?.Map !== undefined);
    await page.evaluate(() => {
        Object.assign(window.google.maps, {
            Geocoder: class {
                geocode(_: unknown, done: (results: unknown, status: string) => void) {
                    const location = {lat: () => 55, lng: () => 0};
                    done([{geometry: {location}}], "OK");
                }
            },
        });
    });
    await widget.getByRole("textbox").fill("NE1 1AA");
    await submit.click();
    await request();
    await expect(page.locator("body")).toHaveAttribute("data-counts", [1, 2, 2, 0, 0].join(","));
});
