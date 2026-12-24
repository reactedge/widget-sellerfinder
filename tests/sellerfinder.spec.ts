import { expect, test, type Locator, type Page } from "@playwright/test";
import tutorsContract from "../public/frenchtutor.json" with { type: "json" };
import sellersContract from "../public/default.json" with { type: "json" };
import tradersContract from "../public/tradesman.json" with { type: "json" };

import tutorRows from "./fixtures/frenchtutor.json" with { type: "json" };
import sellerRows from "./fixtures/default.json" with { type: "json" };
import traderRows from "./fixtures/tradesman.json" with { type: "json" };

const tutors = {...tutorsContract, members: tutorRows};
const traders = {...tradersContract, members: traderRows};
const sellers = {...sellersContract, members: sellerRows};
const directoryUrl = "/api/members?directory=tradehome";

let widget: Locator;
let cards: Locator;
let pins: Locator;
let map: Locator;
let submit: Locator;
let postcode: Locator;
let radius: Locator;
let speciality: Locator;

test.beforeEach(async ({page}) => {
    widget = page.locator("sellerfinder-widget").first();
    cards = widget.locator("[data-seller-card]");
    map = widget.locator(".sellerMap");
    pins = map.getByRole("button");
    submit = widget.getByRole("button", {name: "Search", exact: true});
    postcode = widget.getByRole("textbox");
    radius = widget.getByRole("combobox", {name: "Search radius"});
    speciality = widget.getByRole("combobox", {name: "Business speciality"});
    await openWidget(page, sellers);
    await expect(map).toBeVisible();
});

async function openWidget(page: Page, fixture: {data: object; members: unknown[]}, mapsReady = Promise.resolve()) {
    const {members, ...contract} = fixture;
    await page.route("**" + directoryUrl, route => route.fulfill({json: members}));
    await page.route(/\/(default|frenchtutor|tradesman)\.json/, route => route.fulfill({ json: contract }));
    await page.route("**/reactedge-runtime.json", route => route.fulfill({
        json: { integrations: { directoryApi: {url: directoryUrl}, googleMaps: { apiKey: "test-only" } } },
    }));
    await page.route("https://maps.googleapis.com/**", async route => {
        await mapsReady;
        await route.fulfill({
            contentType: "application/javascript",
            body: `window.google = { maps: {
                Map: class {
                    constructor(element, options) {
                        this.element = element;
                        element.dataset.map = "ready";
                        this.setOptions(options);
                        element.addEventListener("test-map-navigate", ({detail}) => {
                            this.setCenter(detail.center);
                            this.setZoom(detail.zoom);
                        });
                    }
                    setCenter(center) { this.element.dataset.center = JSON.stringify(center); }
                    setZoom(zoom) {
                        this.element.dataset.zoom = String(zoom);
                        delete this.element.dataset.fitRadius;
                    }
                    fitBounds(bounds, padding) {
                        this.setCenter(bounds.center);
                        this.element.dataset.fitRadius = String(bounds.radius);
                        this.element.dataset.fitPadding = String(padding);
                        this.element.dataset.fitCount = String(Number(this.element.dataset.fitCount ?? 0) + 1);
                    }
                    setOptions(options) { this.element.dataset.styles = JSON.stringify(options?.styles ?? []); }
                },
                Circle: class {
                    constructor(options) { this.options = options; }
                    getBounds() { return this.options; }
                },
                Marker: class {
                    constructor(options) {
                        if (options.optimized === false) {
                            const pin = document.createElement("span");
                            pin.setAttribute("role", "button");
                            pin.tabIndex = 0;
                            pin.title = options.title ?? "";
                            pin.dataset.icon = decodeURIComponent(options.icon ?? "");
                            this.pin = pin;
                            this.setPosition(options.position);
                            options.map.element.append(pin);
                        }
                    }
                    setMap(map) { if (!map) this.pin?.remove(); }
                    setPosition(position) { if (this.pin) this.pin.dataset.position = JSON.stringify(position); }
                    setOptions() {}
                },
                event: { addListener() {}, removeListener() {} }
            }};
            window.initMap();`,
        });
    });
    await page.goto("/?reactedge_debug=eager", {waitUntil: "domcontentloaded"});
    await expect(widget).toBeAttached();
}

async function mockLocation(page: Page, latitude: number, longitude: number) {
    await page.evaluate(([lat, lng]) => {
        Object.assign(window.google.maps, {
            Geocoder: class {
                geocode(request: unknown, done: (results: unknown, status: string) => void) {
                    document.body.dataset.lookup = JSON.stringify(request);
                    const location = {lat: () => lat, lng: () => lng};
                    done([{geometry: {location}}], "OK");
                }
            },
        });
    }, [latitude, longitude]);
}

async function searchNearby(page: Page, miles = "10") {
    await expect(map).toBeVisible();
    await mockLocation(page, 51.5074, -0.1278);
    await postcode.fill("SW1A 1AA");
    await radius.selectOption(miles);
    await submit.click();
}

async function checkLoading(page: Page) {
    let releaseMaps!: () => void;
    const mapsReady = new Promise<void>(resolve => { releaseMaps = resolve; });
    await openWidget(page, tutors, mapsReady);
    const loading = widget.getByRole("status").filter({hasText: "Loading tutor map…"});
    await expect(loading).toBeVisible();
    releaseMaps();
    await expect(widget.locator(".sellerMap__title")).toBeVisible();
    await expect(loading).toHaveCount(0);
}

async function checkPreloadedMaps(page: Page) {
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
    await expect(widget.locator(".sellerMap__title")).toBeVisible();
    await expect(widget.locator(".sellerFinderLoading")).toHaveCount(0);
}

test("Display sellers from the directory at their geographical locations on Google Maps.", async ({page}) => {
    await expect(pins).toHaveCount(sellers.members.length);
    for (const [index, seller] of sellers.members.entries()) {
        const pin = pins.nth(index);
        await expect(pin).toHaveAccessibleName(seller.name);
        await expect(pin).toHaveAttribute("data-position", JSON.stringify({lat: seller.lat, lng: seller.lng}));
    }
    await test.step("Wait for Maps to load", () => checkLoading(page));
    await test.step("Clear the loading status when Maps is already available", () => checkPreloadedMaps(page));
});

test("Show a loading status while waiting for the seller directory.", async ({page}) => {
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await page.route("**" + directoryUrl, async route => {
        await pending;
        await route.fulfill({json: sellerRows});
    });
    await page.reload({waitUntil: "domcontentloaded"});
    await expect(widget.getByRole("status")).toHaveText("Loading map…");
    await expect(cards).toHaveCount(0);
    release();
    await expect(pins).toHaveCount(sellerRows.length);
});

test("Inform visitors when the directory has no sellers.", async ({page}) => {
    await openWidget(page, {...sellers, members: []});
    await expect(widget.getByRole("status")).toHaveText("No sellers are available.");
    await expect(cards).toHaveCount(0);
    await expect(submit).toHaveCount(0);
});

test("Allow visitors to retry when the seller directory cannot be loaded.", async ({page}) => {
    await page.route("**" + directoryUrl, route => route.fulfill({json: [{name: "Incomplete"}]}), {times: 1});
    await page.route("**" + directoryUrl, route => route.fulfill({status: 503}), {times: 1});
    await page.reload({waitUntil: "domcontentloaded"});
    const retry = widget.getByRole("button", {name: "Try again"});
    for (const reason of ["unavailable", "invalid"]) {
        await test.step(reason, async () => {
            await expect(widget.getByRole("alert")).toContainText("The seller directory could not be loaded.");
            await expect(cards).toHaveCount(0);
            await retry.click();
        });
    }
    await expect(pins).toHaveCount(sellerRows.length);
    await expect(retry).toHaveCount(0);
});

test("Apply the initial map centre and zoom level defined in the contract.", async ({page}) => {
    await openWidget(page, traders);
    const canvas = map.locator("[data-map]");
    await expect(canvas).toHaveAttribute("data-center", JSON.stringify(traders.data.defaultCenter));
    await expect(canvas).toHaveAttribute("data-zoom", String(traders.data.zoom));
});

test("Apply the map theme defined in the contract or use the default theme when unspecified.", async ({page}) => {
    await expect(map.locator("[data-map]")).toHaveAttribute("data-styles", "[]");
    await expect(pins.first()).toHaveAttribute("data-icon", "");
    for (const [mapTheme, colour] of Object.entries({cafe: "#8B304A", tradesman: "#FF782D", artist: "#9C554E"})) {
        await test.step(mapTheme, async () => {
            await openWidget(page, {...sellers, data: {...sellers.data, mapTheme}});
            await expect(map.locator("[data-map]")).toHaveAttribute("data-styles", /geometry/);
            await expect(pins).toHaveCount(sellers.members.length);
            for (const [index, seller] of sellers.members.entries()) {
                await expect(pins.nth(index)).toHaveAccessibleName(seller.name);
                await expect(pins.nth(index)).toHaveAttribute("data-icon", new RegExp(colour));
            }
        });
    }
});

test("Allow visitors to search for sellers by postcode within the country defined in the contract.", async ({page}) => {
    await openWidget(page, tutors);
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
    const alert = widget.getByRole("alert");
    await input.fill("bh154ey");
    await submit.click();
    await expect(alert).toContainText("Postcode search is unavailable");
    await expect(page.locator("body")).toHaveAttribute("data-lookup", JSON.stringify({
        address: "BH15 4EY", componentRestrictions: {country: "gb"},
    }));
    await expect(input).toHaveValue("bh154ey");
    await expect(title).toHaveText(`${tutors.members.length} Tutors found`);
    await submit.click();
    await expect(alert).toHaveText("Postcode not found");
    await input.fill("SW1A 1AA");
    await submit.click();
    await expect(alert).toHaveCount(0);
    await expect(title).toHaveText("1 Tutor found");
    await openWidget(page, {...sellers, data: {...sellers.data, country: "fr"}});
    await expect(map).toBeVisible();
    await mockLocation(page, 48.86, 2.35);
    await postcode.fill("75001");
    await submit.click();
    await expect(page.locator("body")).toHaveAttribute("data-lookup", JSON.stringify({
        address: "75001", componentRestrictions: {country: "fr"},
    }));
});

test("Allow visitors to select a search radius using the distance units associated with the configured country.", async ({page}) => {
    await radius.selectOption({label: "30 mi"});
    await expect(radius).toHaveValue("30");
    await openWidget(page, {...sellers, data: {...sellers.data, country: "fr"}});
    await radius.selectOption({label: "50 km"});
    await expect(radius).toHaveValue("50");
});

const london = sellers.members[0]!;
const nearby = {...london, id: "near", name: "North studio", lat: london.lat + 0.1};
const distant = {...london, id: "far", name: "Country studio", lat: london.lat + 0.3};
const studios = {...sellers, members: [distant, nearby, london]};

test("Fit the map to the selected search radius after a successful postcode search, preserving manual map navigation until the next search.", async ({page}) => {
    await openWidget(page, studios);
    const canvas = map.locator("[data-map]");
    await expect(canvas).toHaveAttribute("data-zoom", String(studios.data.zoom));

    await searchNearby(page);
    await expect(canvas).toHaveAttribute("data-fit-count", "1");
    await expect(canvas).toHaveAttribute("data-center", JSON.stringify({lat: 51.5074, lng: -0.1278}));
    await expect.poll(async () => Number(await canvas.getAttribute("data-fit-radius"))).toBeCloseTo(16093.44, 0);
    await expect(canvas).toHaveAttribute("data-fit-padding", "32");
    await expect(pins).toHaveCount(2);

    await radius.selectOption("30");
    await expect(canvas).toHaveAttribute("data-fit-count", "1");
    await submit.click();
    await expect(canvas).toHaveAttribute("data-fit-count", "2");
    await expect.poll(async () => Number(await canvas.getAttribute("data-fit-radius"))).toBeCloseTo(48280.32, 0);
    await expect(pins).toHaveCount(3);

    await mockLocation(page, 55, 0);
    await postcode.fill("NE1 1AA");
    await submit.click();
    await expect(pins).toHaveCount(0);
    await expect(canvas).toHaveAttribute("data-fit-count", "3");
    await expect(canvas).toHaveAttribute("data-center", JSON.stringify({lat: 55, lng: 0}));

    await radius.selectOption("10");
    await submit.click();
    await expect(canvas).toHaveAttribute("data-fit-count", "4");
    await expect.poll(async () => Number(await canvas.getAttribute("data-fit-radius"))).toBeCloseTo(16093.44, 0);

    const france = {
        ...traders,
        data: {...traders.data, country: "fr", defaultCenter: {lat: 46.6, lng: 2.4}, zoom: 6},
        members: traders.members.map((seller, index) => ({...seller, lat: 48.86 + index * 0.01, lng: 2.35}))
    };
    await openWidget(page, france);
    await expect(canvas).toHaveAttribute("data-zoom", "6");
    await mockLocation(page, 48.86, 2.35);
    await postcode.fill("75001");
    await radius.selectOption("50");
    await submit.click();
    await expect(canvas).toHaveAttribute("data-fit-radius", "50000");
    await expect(canvas).toHaveAttribute("data-fit-count", "1");

    const manualCenter = {lat: 48.87, lng: 2.36};
    await canvas.evaluate((element, center) => element.dispatchEvent(new CustomEvent("test-map-navigate", {
        detail: {center, zoom: 11}
    })), manualCenter);
    await widget.locator("summary").click();
    await widget.getByRole("button", {name: "Boilers", exact: true}).click();
    await expect(pins).toHaveCount(1);
    await expect(canvas).toHaveAttribute("data-fit-count", "1");
    await expect(canvas).toHaveAttribute("data-center", JSON.stringify(manualCenter));
    await expect(canvas).toHaveAttribute("data-zoom", "11");

    await widget.locator("summary").click();
    await submit.click();
    await expect(canvas).toHaveAttribute("data-fit-count", "2");
    await expect(canvas).toHaveAttribute("data-fit-radius", "50000");
    await expect(canvas).toHaveAttribute("data-center", JSON.stringify({lat: 48.86, lng: 2.35}));

    await postcode.fill("");
    await submit.click();
    await expect(canvas).toHaveAttribute("data-center", JSON.stringify(france.data.defaultCenter));
    await expect(canvas).toHaveAttribute("data-zoom", String(france.data.zoom));
    await expect(canvas).not.toHaveAttribute("data-fit-radius", /.+/);
});

test("Display sellers within the selected radius and order the results by proximity to the searched postcode.", async ({page}) => {
    await openWidget(page, studios);
    await searchNearby(page);
    const names = cards.getByRole("heading");
    await expect(names).toHaveText([london.name, nearby.name]);
    await radius.selectOption("30");
    await submit.click();
    await expect(names).toHaveText([london.name, nearby.name, distant.name]);
});

test("Allow visitors to search by speciality without entering a postcode.", async ({page}) => {
    await openWidget(page, traders);
    await expect(postcode).toHaveValue("");
    await speciality.selectOption("Boilers");
    await submit.click();
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText("Demo Plumbing");
    await expect(widget.locator(".sellerMap__title")).toHaveText("1 trader found");
    await speciality.selectOption("");
    await submit.click();
    await expect(cards).toHaveCount(traders.members.length);
});

test("Allow visitors to combine a speciality search with a postcode and search radius.", async ({page}) => {
    const remote = {...traders.members[1], id: "remote", name: "Remote electrician", lat: 52};
    await openWidget(page, {...traders, members: [...traders.members, remote]});
    await expect(map).toBeVisible();
    await mockLocation(page, 50.74, -1.98);
    await postcode.fill("BH15 4EY");
    await radius.selectOption("10");
    await speciality.selectOption("Electricians");
    await submit.click();
    await expect(cards.locator(".sellerCard__title")).toHaveText(["Demo Solar", "Demo Electrical"]);
    await expect(cards.locator(".sellerCard__distance")).toHaveCount(2);
});

test("Allow visitors to filter sellers by their primary category or additional specialities.", async ({page}) => {
    await openWidget(page, traders);
    await speciality.selectOption("Plumbers");
    await submit.click();
    await expect(cards).toHaveText([/Demo Plumbing/]);
    await speciality.selectOption("");
    await submit.click();
    await expect(cards).toHaveCount(traders.members.length);
    await page.setViewportSize({width: 375, height: 800});
    const summary = widget.locator("summary");
    await summary.click();
    const group = widget.getByRole("region", {name: "Filter results by speciality"});
    const boilers = group.getByRole("button", {name: "Boilers"});
    const lighting = group.getByRole("button", {name: "Lighting"});
    await expect(boilers).toBeVisible();
    await expect(lighting).toBeVisible();
    expect(await group.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);

    await boilers.press("Enter");
    await expect(boilers).toHaveAttribute("aria-pressed", "true");
    await expect(lighting).toHaveCount(0);
    await expect(pins).toHaveCount(1);
    await expect(pins).toHaveAccessibleName("Demo Plumbing");
    await expect(summary).toHaveText("Traders on the map (1)");
    await expect(widget.locator(".sellerMap__title")).toHaveText("1 trader found");
    await expect(cards).toHaveText([/Demo Plumbing/]);
    await boilers.press("Space");
    await expect(lighting).toBeVisible();
    await expect(cards).toHaveCount(traders.members.length);

    await boilers.click();
    await summary.click();
    await widget.getByRole("combobox", {name: "Business speciality"}).selectOption("Electricians");
    await widget.getByRole("button", {name: "Search", exact: true}).click();
    await summary.click();
    await expect(boilers).toHaveCount(0);
    await expect(lighting).toBeVisible();
    await lighting.click();
    await expect(cards).toHaveText([/Demo Electrical/]);
    await lighting.click();
    await expect(cards).toHaveCount(2);
    await group.getByRole("button", {name: "Solar panels"}).click();
    await expect(cards).toHaveText([/Demo Solar/]);
    await expect(group.getByRole("button", {name: "Battery storage"})).toBeVisible();
});

test("Update the map markers to reflect the matching sellers.", async ({page}) => {
    await openWidget(page, traders);
    await expect(pins).toHaveCount(traders.members.length);
    for (const [filter, name] of [["Boilers", "Demo Plumbing"], ["Lighting", "Demo Electrical"]] as const) {
        await speciality.selectOption(filter);
        await submit.click();
        await expect(pins).toHaveCount(1);
        await expect(pins).toHaveAccessibleName(name);
    }
    await speciality.selectOption("");
    await submit.click();
    await expect(pins).toHaveCount(traders.members.length);
});

test("Display seller cards when the listing is enabled or when the preference is unspecified in the contract.", async ({page}) => {
    await expect(cards).toHaveCount(sellers.members.length);
    await expect(cards.first()).toBeVisible();
    await openWidget(page, traders);
    await widget.locator("summary").click();
    await expect(cards).toHaveCount(traders.members.length);
    await expect(cards.first()).toBeVisible();
});

test("Display the seller listing in a collapsible section when collapsedListingLabel is provided in the contract, using its value as the toggle label.", async ({page}) => {
    await openWidget(page, tutors);
    const toggle = widget.locator("summary");
    await expect(toggle).toHaveText(`${tutors.data.collapsedListingLabel} (${tutors.members.length})`);
    await expect(cards.first()).toBeHidden();
    await postcode.fill("SW1A 1AA");
    await radius.selectOption("30");
    await toggle.click();
    await expect(cards.first()).toBeVisible();
    await expect(submit).toBeHidden();
    await toggle.press("Enter");
    await expect(cards.first()).toBeHidden();
    await expect(submit).toBeVisible();
    await expect(postcode).toHaveValue("SW1A 1AA");
    await expect(radius).toHaveValue("30");
});

test("Display the seller listing permanently expanded when collapsedListingLabel is omitted from the contract and the listing is enabled.", async ({page}) => {
    await expect(cards.first()).toBeVisible();
    await expect(widget.locator("summary")).toHaveCount(0);
    await openWidget(page, {...sellers, data: {...sellers.data, showListing: true}});
    await expect(cards.first()).toBeVisible();
    await expect(widget.locator("summary")).toHaveCount(0);
    await searchNearby(page);
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toBeVisible();
});

const hiddenListing = {...traders, data: {...traders.data, showListing: false}};

test("Keep the map and search controls available without seller cards when the listing is disabled in the contract.", async ({page}) => {
    await openWidget(page, hiddenListing);
    await expect(map).toBeVisible();
    await expect(submit).toBeVisible();
    await expect(postcode).toBeVisible();
    await expect(radius).toBeVisible();
    await speciality.selectOption("Boilers");
    await submit.click();
    await expect(pins).toHaveCount(1);
    await expect(pins).toHaveAccessibleName("Demo Plumbing");
    await expect(widget.locator("summary, .sellerListing, [data-seller-card]")).toHaveCount(0);
});

test("Display each seller's name, category, description, rating and distance when available and the seller listing is visible.", async ({page}) => {
    await openWidget(page, studios);
    await searchNearby(page);
    await expect(cards).toHaveCount(2);
    for (const [index, seller] of [london, nearby].entries()) {
        const card = cards.nth(index);
        await expect(card).toBeVisible();
        await expect(card.getByRole("heading")).toHaveText(seller.name);
        await expect(card).toContainText(seller.category);
        await expect(card).toContainText(seller.description);
        await expect(card).toContainText(`Rating: ${seller.rating.toFixed(1)}`);
    }
    // A 0.1 degree change in latitude is about 11.12 km or 6.91 miles.
    await expect(cards.first()).toContainText("Distance: 0.0 miles");
    await expect(cards.last()).toContainText("Distance: 6.9 miles");
});

test("Allow visitors to visit a seller's website when the seller listing is visible and a website URL is provided.", async ({page, context}) => {
    await openWidget(page, traders);
    await widget.locator("summary").click();
    const links = cards.getByRole("link");
    await expect(links).toHaveCount(traders.members.length);
    for (const [index, seller] of traders.members.entries()) {
        await expect(links.nth(index)).toHaveAttribute("href", seller.website);
    }
    await context.route("https://example.com/**", route => route.fulfill({body: "Seller website"}));
    const popup = page.waitForEvent("popup");
    await links.first().click();
    await expect(await popup).toHaveURL(traders.members[0]!.website);
});

test("Inform visitors when no sellers match their search criteria.", async ({page}) => {
    await openWidget(page, tutors);
    await expect(map).toBeVisible();
    await mockLocation(page, 55, 0);
    await postcode.fill("NE1 1AA");
    await submit.click();
    await expect(widget.locator(".sellerMap__title")).toHaveText("0 Tutors found");
    await widget.locator("summary").click();
    await expect(widget.locator(".sellerResults__empty")).toHaveText("No Tutors found within the selected distance.");
    await expect(cards).toHaveCount(0);
    await expect(pins).toHaveCount(0);
});

async function listen(page: Page) {
    await page.evaluate(() => {
        window.addEventListener("reactedge:seller-results", event => {
            const rows = (event as CustomEvent<{sellers: {id: string}[]}>).detail.sellers;
            document.body.dataset.results = JSON.stringify(rows.map(row => row.id));
        });
    });
}

async function requestLatest(page: Page) {
    await page.evaluate(() => {
        delete document.body.dataset.results;
        window.dispatchEvent(new CustomEvent("reactedge:request-seller-results"));
    });
}

test("Publish search results to the Seller Listing widget or other listening components, even when the internal listing is disabled.", async ({page}) => {
    for (const contract of [traders, hiddenListing]) {
        await test.step(contract.data.showListing ? "Listing enabled" : "Listing disabled", async () => {
            await openWidget(page, contract);
            await expect(map).toBeVisible();
            await listen(page);
            await speciality.selectOption("Plumbers");
            await submit.click();
            await expect(page.locator("body")).toHaveAttribute("data-results", '["demo-trader-01"]');
            await speciality.selectOption("Electricians");
            await submit.click();
            await expect(page.locator("body")).toHaveAttribute("data-results", '["demo-trader-02","demo-trader-03"]');
        });
    }
});

test("Supply the latest available search results when requested by the Seller Listing widget or another component.", async ({page}) => {
    await openWidget(page, hiddenListing);
    await expect(map).toBeVisible();
    await speciality.selectOption("Plumbers");
    await submit.click();
    await expect(pins).toHaveCount(1);
    await speciality.selectOption("Electricians");
    await submit.click();
    await expect(pins).toHaveCount(2);
    await listen(page);
    await requestLatest(page);
    await expect(page.locator("body")).toHaveAttribute("data-results", '["demo-trader-02","demo-trader-03"]');
    await mockLocation(page, 55, 0);
    await postcode.fill("NE1 1AA");
    await submit.click();
    await expect(pins).toHaveCount(0);
    await requestLatest(page);
    await expect(page.locator("body")).toHaveAttribute("data-results", "[]");
});
