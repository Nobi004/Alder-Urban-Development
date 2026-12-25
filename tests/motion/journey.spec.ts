import { expect, test, type Page } from "@playwright/test";

const FILM = "#journey";
const SHOTS = ["harvest", "storage", "loading", "road", "fuel", "hotel"];
/** The middle of each shot, as a share of the film. */
const MIDDLES = SHOTS.map((_, index) => (index + 0.5) / SHOTS.length);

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

/** The footage: which shot covers the others, and which ones move. */
const footage = (page: Page) =>
  page.locator(`${FILM} [data-film-shot]`).evaluateAll((all) => {
    // `inset(0%)` or none: the shot is fully open.
    const open = all.flatMap((el, index) =>
      /^none$|^inset\(0(px|%)?[ )]/.test(getComputedStyle(el).clipPath) ? [index] : [],
    );
    const videos = all.map((el) => el.querySelector("video")!);
    return {
      onTop: Math.max(...open),
      playing: videos.flatMap((video, index) => (!video.paused && video.readyState >= 2 ? [index] : [])),
      times: videos.map((video) => video.currentTime),
      shown: videos.map((video) => video.style.opacity === "1"),
    };
  });

for (const [locale, width, height] of [["en", 1280, 800], ["ar", 1280, 800], ["en", 390, 844]] as const) {
  test(`${locale} ${width}: footage and captions follow the scroll`, async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    const clips = new Set<string>();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      const film = /film-[\w-]+\.mp4/.exec(request.url());
      if (film) clips.add(film[0]);
    });
    await page.setViewportSize({ width, height });
    await page.goto(`/${locale}`);
    await page.waitForTimeout(1000);
    for (const [index, progress] of MIDDLES.entries()) {
      await seek(page, progress);
      expect(await captions(page)).toEqual([index]);
      await expect.poll(async () => (await footage(page)).playing).toEqual([index]);
      const before = await footage(page);
      expect(before.onTop).toBe(index);
      expect(before.shown[index]).toBe(true);
      await expect.poll(async () => (await footage(page)).times[index]).not.toBe(before.times[index]);
    }
    const suffix = width < 768 ? "-phone.mp4" : ".mp4";
    expect([...clips].sort()).toEqual(SHOTS.map((name) => `film-${name}${suffix}`).sort());
    await seek(page, 0);
    expect(await captions(page)).toEqual([0]);
    expect((await footage(page)).onTop).toBe(0);
    expect(errors).toEqual([]);
  });
}

test("without its footage the film shows a still for each shot", async ({ page }) => {
  await page.route("**/film-*.mp4", (route) => route.abort());
  await page.goto("/en");
  await page.waitForTimeout(1000);
  for (const [index, progress] of MIDDLES.entries()) {
    await seek(page, progress);
    const now = await footage(page);
    expect(now.onTop).toBe(index);
    expect(now.shown).toEqual(SHOTS.map(() => false));
    const still = page.locator(`${FILM} [data-film-shot]`).nth(index).locator("img");
    await expect
      .poll(() => still.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
      .toBeGreaterThan(0);
  }
});

for (const [name, options] of [
  ["reduced motion", { reducedMotion: "reduce" as const }],
  ["no JavaScript", { javaScriptEnabled: false }],
] as const) {
  test(`${name}: stills and all captions, nothing moves`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ ...options, baseURL });
    const page = await context.newPage();
    const clips: string[] = [];
    page.on("request", (request) => request.url().endsWith(".mp4") && clips.push(request.url()));
    await page.goto("/en");
    const all = await page.locator(`${FILM} [data-caption]`).all();
    expect(all).toHaveLength(6);
    for (const caption of all) {
      await caption.scrollIntoViewIfNeeded();
      await expect(caption).toBeVisible();
      await expect(caption).toHaveCSS("opacity", "1");
      await expect(caption.locator("img")).toBeVisible();
    }
    await expect(page.locator(`${FILM} [data-film-shot]`).first()).toBeHidden();
    expect(clips).toEqual([]);
    await context.close();
  });
}

test("the pause button stops the film, also after scrolling on", async ({ page }) => {
  test.slow();
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await seek(page, MIDDLES[3]);
  await expect.poll(async () => (await footage(page)).playing).toEqual([3]);
  const button = page.locator(FILM).getByRole("button");
  await button.click();
  await expect.poll(async () => (await footage(page)).playing).toEqual([]);
  const paused = (await footage(page)).times[3];
  await page.waitForTimeout(600);
  expect((await footage(page)).times[3]).toBe(paused);
  await seek(page, MIDDLES[4]);
  expect((await footage(page)).playing).toEqual([]);
  await button.click();
  await expect.poll(async () => (await footage(page)).playing).toEqual([4]);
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

test("the film's footage loads only when a visitor stops near the film", async ({ page }) => {
  const film: string[] = [];
  page.on("request", (request) => {
    if (/film-[\w-]+\.mp4/.test(request.url())) film.push(request.url());
  });
  await page.goto("/en");
  await page.waitForTimeout(2000);
  expect(film).toEqual([]);
  // A menu link travels past the film without stopping.
  await page.locator('header a[href$="#contact"]').first().click();
  await page.waitForTimeout(3000);
  expect(film).toEqual([]);
  // Only the shot on screen and the next one.
  await seek(page, 0.05);
  await expect.poll(() => film.length).toBe(2);
});
