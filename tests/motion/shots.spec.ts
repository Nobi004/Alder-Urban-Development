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

test("with reduced motion no shot is loaded and the stills show", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  const clips: string[] = [];
  page.on("request", (request) => request.url().endsWith(".mp4") && clips.push(request.url()));
  await page.goto("/en");
  await scrollToAt(page, "#sectors", 0.3);
  await page.waitForTimeout(500);
  await scrollToAt(page, "#fuel-stations", 0.1);
  await page.waitForTimeout(500);
  expect(clips).toEqual([]);
  await expect(page.locator("#fuel-stations [data-shot] img").first()).toBeVisible();
  await context.close();
});
