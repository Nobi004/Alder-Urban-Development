import { expect, test, type Page } from "@playwright/test";

/** Puts the top of an element at a share of the screen height. */
async function scrollToAt(page: Page, selector: string, share: number) {
  await page.evaluate(
    ([target, at]) => {
      const top = document.querySelector(target as string)!.getBoundingClientRect().top;
      window.scrollTo(0, top + window.scrollY - window.innerHeight * (at as number));
    },
    [selector, share],
  );
}

for (const [name, width, height] of [["desktop", 1440, 900], ["tablet", 882, 889], ["phone", 390, 844]] as const) {
  test(`${name}: each fuel service brings its own moving shot`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/en");
    await page.waitForTimeout(1000);
    await scrollToAt(page, "#fuel-stations", 1.3);
    await page.waitForFunction(() =>
      [...document.querySelectorAll<HTMLVideoElement>("#fuel-stations video")].every((v) => v.readyState >= 2),
    );

    for (const [index, shot] of ["fuel", "shop", "care"].entries()) {
      await scrollToAt(page, `#fuel-stations li:nth-child(${index + 1})[data-step]`, 0.5);
      // The shot on top is the right one, is on screen, and really moves.
      const onTop = () =>
        page.evaluate(() => {
          const layers = [...document.querySelectorAll<HTMLElement>("#fuel-stations [data-shot]")];
          const top = layers.sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
          const video = top.querySelector("video")!;
          const box = top.getBoundingClientRect();
          return { src: video.dataset.src, time: video.currentTime, shown: box.bottom > 100 && box.top < innerHeight / 2 };
        });
      await expect.poll(async () => (await onTop()).src).toContain(`station-${shot}.mp4`);
      await expect.poll(async () => (await onTop()).time).toBeGreaterThan(0.5);
      expect((await onTop()).shown).toBe(true);
    }
  });
}

for (const locale of ["en", "ar"]) {
  test(`${locale}: the sector cards are dealt out of one stack`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/${locale}`);
    await page.waitForTimeout(1000);
    const spread = () =>
      page.evaluate(() => {
        const centres = [...document.querySelectorAll("[data-sector-card]")].map((card) => {
          const box = card.getBoundingClientRect();
          return box.left + box.width / 2;
        });
        return Math.max(...centres) - Math.min(...centres);
      });
    await scrollToAt(page, "#sectors", 1.2);
    await expect.poll(spread).toBeLessThan(5);
    await scrollToAt(page, "#sectors", 0.2);
    await expect.poll(spread).toBeGreaterThan(600);
    await expect
      .poll(() => page.evaluate(() => document.querySelector<HTMLVideoElement>("[data-sector-card] video")!.currentTime))
      .toBeGreaterThan(0.5);
  });
}

const STRIP = "#food-supply-chain figure";
/** The word on the slide that is shown, and how its clip is doing. */
const strip = (page: Page) =>
  page.locator(STRIP).evaluate((el) => {
    const slide = el.querySelector('[aria-hidden="false"]')!;
    const video = slide.querySelector("video")!;
    return { word: slide.querySelector("[data-word]")!.textContent, moving: !video.paused, time: video.currentTime };
  });

test("the food strip opens like a window and plays its three stages once", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1000);
  const inset = () =>
    page.evaluate(() => {
      const box = document.querySelector("#food-supply-chain figure > div")!;
      return Number(/inset\([\d.]+% ([\d.]+)%/.exec(getComputedStyle(box).clipPath)?.[1] ?? 0);
    });
  await scrollToAt(page, STRIP, 0.95);
  await expect.poll(inset).toBeGreaterThan(15);
  await scrollToAt(page, STRIP, 0.1);
  await expect.poll(inset).toBe(0);
  for (const word of ["Picked", "Sorted", "Shipped"]) {
    await expect.poll(async () => (await strip(page)).word, { timeout: 9000 }).toBe(word);
    await expect.poll(async () => (await strip(page)).time).toBeGreaterThan(0.5);
  }
  await expect(page.locator(STRIP).getByRole("button", { name: "Play the clips" })).toBeVisible({ timeout: 9000 });
  expect(await strip(page)).toMatchObject({ word: "Shipped", moving: false });
});

test("the food strip obeys its pause button and stays where the visitor puts it", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await scrollToAt(page, STRIP, 0.1);
  await expect.poll(async () => (await strip(page)).time).toBeGreaterThan(0.5);
  await page.locator(STRIP).getByRole("button", { name: "Pause the clips" }).click();
  const held = await strip(page);
  expect(held.moving).toBe(false);
  await page.waitForTimeout(6000);
  expect(await strip(page)).toEqual(held);
  await page.locator(STRIP).getByRole("button", { name: "Play the clips" }).click();
  await expect.poll(async () => (await strip(page)).time).toBeGreaterThan(held.time);
  // Moving the strip by hand ends the tour.
  await page.locator(STRIP).getByRole("button", { name: "Next image" }).click();
  await expect.poll(async () => (await strip(page)).word).toBe("Sorted");
  await page.waitForTimeout(6500);
  expect(await strip(page)).toMatchObject({ word: "Sorted", moving: false });
});

test("pausing the food strip while its clip still loads keeps it still", async ({ page }) => {
  await page.route(/strip-.*\.mp4/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.continue();
  });
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await scrollToAt(page, STRIP, 0.1);
  await page.locator(STRIP).getByRole("button", { name: "Pause the clips" }).click();
  await page.waitForTimeout(4500);
  expect(await strip(page)).toMatchObject({ word: "Picked", moving: false, time: 0 });
  await expect(page.locator(STRIP).getByRole("button", { name: "Play the clips" })).toBeVisible();
});

test("the food strip and its buttons fit on a phone held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/en");
  expect((await page.locator(STRIP).boundingBox())!.height).toBeLessThanOrEqual(390 - 80);
});

for (const [locale, width, height] of [["en", 1280, 800], ["ar", 1280, 800], ["en", 390, 844]] as const) {
  test(`${locale} ${width}: the hotel doors open on its footage`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/${locale}`);
    await page.waitForTimeout(1000);
    /** The free width between the two doors, as a share of the screen. */
    const gap = () =>
      page.evaluate(() => {
        const [a, b] = [...document.querySelectorAll("#hospitality [data-door]")]
          .map((door) => door.getBoundingClientRect())
          .sort((one, other) => one.left - other.left);
        return (b.left - a.right) / innerWidth;
      });
    await scrollToAt(page, "#hospitality", 0.95);
    await expect.poll(gap).toBeLessThan(0.01);
    await scrollToAt(page, "#hospitality", 0.1);
    await expect.poll(gap).toBeGreaterThanOrEqual(1);
    const video = page.locator("#hospitality video");
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0.5);
    // The headline has arrived at the edge of the text column.
    const edges = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("#hospitality-title [data-line-wrap]")].map((line) =>
          Math.round(line.getBoundingClientRect().left - line.parentElement!.getBoundingClientRect().left),
        ),
      );
    await expect.poll(edges).toEqual([0, 0]);
  });
}

for (const [locale, width, height] of [["en", 1280, 800], ["ar", 390, 844]] as const) {
  test(`${locale} ${width}: the news is printed from grey to colour`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/${locale}`);
    await page.waitForTimeout(1000);
    const lead = page.locator("#news [data-story]").first();
    // Grey newsprint waits just inside the screen, with its text readable.
    await scrollToAt(page, "#news [data-story]", 0.85);
    await page.waitForTimeout(800);
    await expect(lead.locator("[data-newsprint]")).toBeVisible();
    await expect(lead.locator("h3")).toHaveCSS("opacity", "1");
    // Then the roller lays the colour, and nothing is left on the picture.
    for (const index of [0, 1, 2]) {
      await scrollToAt(page, `#news li:nth-child(${index + 1}) [data-story]`, 0.3);
      const story = page.locator("#news [data-story]").nth(index);
      await expect(story.locator("[data-newsprint]")).toBeHidden();
      await expect(story.locator("[data-roller]")).toBeHidden();
      await expect(story.locator("img")).toBeVisible();
    }
  });
}

test("with reduced motion no shot is loaded and the stills show", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  const clips: string[] = [];
  page.on("request", (request) => request.url().endsWith(".mp4") && clips.push(request.url()));
  await page.goto("/en");
  await scrollToAt(page, "#sectors", 0.3);
  await page.waitForTimeout(500);
  await scrollToAt(page, "#food-supply-chain figure", 0.1);
  await page.waitForTimeout(500);
  await scrollToAt(page, "#fuel-stations", 0.1);
  await page.waitForTimeout(500);
  await scrollToAt(page, "#hospitality", 0.1);
  await page.waitForTimeout(500);
  await expect(page.locator("#hospitality [data-door]").first()).toHaveCSS("opacity", "0");
  await expect(page.locator("#news [data-newsprint]").first()).toBeHidden();
  expect(clips).toEqual([]);
  await expect(page.locator("#fuel-stations [data-shot] img").first()).toBeVisible();
  await context.close();
});
