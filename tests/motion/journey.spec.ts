import { expect, test, type Page } from "@playwright/test";

const FILM = "#journey";
const CANVAS = `${FILM} canvas[data-ready]`;

/** Go to a point in the film: 0 is its start, 1 its end. */
async function seek(page: Page, progress: number) {
  await page.locator(FILM).evaluate((el, p) => {
    const top = el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + p * (el.clientHeight - innerHeight), behavior: "instant" });
  }, progress);
  await page.waitForTimeout(1500);
}

/** Which captions show, by index. */
const captions = (page: Page) =>
  page.locator(`${FILM} [data-caption]`).evaluateAll((all) =>
    all.flatMap((el, index) => (Number(getComputedStyle(el).opacity) > 0.99 ? [index] : [])),
  );

for (const locale of ["en", "ar"]) {
  test(`${locale}: the film starts and its captions follow the scroll`, async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/${locale}`);
    await page.waitForTimeout(1000);
    await seek(page, 0);
    await expect(page.locator(CANVAS)).toBeAttached({ timeout: 30_000 });
    // One moment in the middle of each shot: tree, cold store, dock, road, fuel, hotel.
    for (const [index, progress] of [0.05, 0.2, 0.4, 0.63, 0.81, 0.99].entries()) {
      await seek(page, progress);
      expect(await captions(page)).toEqual([index]);
    }
    await seek(page, 0);
    expect(await captions(page)).toEqual([0]);
    expect(errors).toEqual([]);
  });
}

test("without WebGL the film shows a still for each shot", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await seek(page, 0);
  await expect(page.locator(`${FILM}[data-still]`)).toBeAttached({ timeout: 30_000 });
  const stills = page.locator(`${FILM} [data-next-still]`);
  await expect(stills).toHaveCount(5);
  const shown = () =>
    stills.evaluateAll((all) => all.filter((el) => getComputedStyle(el).opacity === "1").length);
  for (const [index, progress] of [0.05, 0.2, 0.4, 0.63, 0.81, 0.99].entries()) {
    await seek(page, progress);
    expect(await shown()).toBe(index);
  }
  await expect(stills.last().locator("img")).toHaveJSProperty("complete", true);
  expect(
    await stills.last().locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
});

for (const [name, options] of [
  ["reduced motion", { reducedMotion: "reduce" as const }],
  ["no JavaScript", { javaScriptEnabled: false }],
] as const) {
  test(`${name}: stills and all captions, nothing moves`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ ...options, baseURL });
    const page = await context.newPage();
    await page.goto("/en");
    const all = await page.locator(`${FILM} [data-caption]`).all();
    expect(all).toHaveLength(6);
    for (const caption of all) {
      await caption.scrollIntoViewIfNeeded();
      await expect(caption).toBeVisible();
      await expect(caption).toHaveCSS("opacity", "1");
      await expect(caption.locator("img")).toBeVisible();
    }
    await expect(page.locator(`${FILM} canvas`)).toBeHidden();
    await context.close();
  });
}

test("the pause button stops the drive", async ({ page }) => {
  test.slow();
  await page.goto("/en");
  await page.waitForTimeout(1000);
  // On the open road, where the truck rolls on between scrolls.
  await seek(page, 0.66);
  await expect(page.locator(CANVAS)).toBeAttached({ timeout: 30_000 });
  await page.waitForTimeout(3000);
  const picture = () => page.locator(`${FILM} canvas`).screenshot();
  const before = await picture();
  await page.waitForTimeout(400);
  expect((await picture()).equals(before)).toBe(false);
  await page.locator(FILM).getByRole("button").click();
  await page.mouse.move(5, 400);
  await page.waitForTimeout(1500);
  const paused = await picture();
  await page.waitForTimeout(600);
  expect((await picture()).equals(paused)).toBe(true);
});

test("the film can be skipped", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await seek(page, 0.1);
  await page.locator(FILM).getByRole("link", { name: "Skip the film" }).click();
  await page.waitForTimeout(2500);
  const top = await page
    .locator("#food-supply-chain")
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs(top)).toBeLessThan(120);
});

test("the film's code loads only when a visitor stops near the film", async ({ page }) => {
  const film: string[] = [];
  page.on("response", async (response) => {
    if (!/\.js(\?|$)/.test(response.url())) return;
    const text = await response.text().catch(() => "");
    if (text.includes("WebGLRenderer")) film.push(response.url());
  });
  await page.goto("/en");
  await page.waitForTimeout(2000);
  expect(film).toEqual([]);
  // A menu link travels past the film without stopping.
  await page.locator('header a[href$="#contact"]').first().click();
  await page.waitForTimeout(3000);
  expect(film).toEqual([]);
  await seek(page, 0.1);
  await expect(page.locator(CANVAS)).toBeAttached({ timeout: 30_000 });
  expect(film.length).toBeGreaterThan(0);
});
