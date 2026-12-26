import { expect, test } from "@playwright/test";

/** Regression tests for problems found when the hero was reviewed. */

for (const locale of ["en", "ar"]) {
  test(`${locale}: headline words stay on screen during the exit`, async ({ page }) => {
    for (const [width, height] of [[768, 1024], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      await page.goto(`/${locale}`);
      await page.waitForTimeout(1300);
      for (const progress of [0.5, 0.7]) {
        await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), height * progress);
        await page.waitForTimeout(1000);
        const edges = await page.locator("h1 [data-line-wrap]").evaluateAll((lines) =>
          lines.map((line) => {
            const boxes = Array.from(line.querySelectorAll(".motion-rise")).map((unit) =>
              unit.getBoundingClientRect(),
            );
            return [
              Math.min(...boxes.map((b) => b.left)),
              Math.max(...boxes.map((b) => b.right)),
            ];
          }),
        );
        for (const [left, right] of edges) {
          expect(left).toBeGreaterThanOrEqual(0);
          expect(right).toBeLessThanOrEqual(width);
        }
      }
    }
  });

  test(`${locale}: hero copy is still readable when a short screen reaches it`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(`/${locale}`);
    await page.waitForTimeout(1300);
    const meta = page.locator("[data-hero-meta]");
    const below = await meta.evaluate((el) => el.getBoundingClientRect().bottom - innerHeight);
    await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), Math.max(0, below));
    await page.waitForTimeout(1000);
    expect(Number(await meta.evaluate((el) => getComputedStyle(el).opacity))).toBeGreaterThan(0.95);
  });
}

test("the hero footage can be paused and stays paused", async ({ page }) => {
  await page.goto("/en");
  const paused = () => page.locator("#hero video").evaluate((v: HTMLVideoElement) => v.paused);
  await expect.poll(paused).toBe(false);
  await page.locator("#hero").getByRole("button", { name: "Pause background video" }).click();
  expect(await paused()).toBe(true);
  await page.evaluate(() => scrollTo({ top: 3000, behavior: "instant" }));
  await page.waitForTimeout(400);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(600);
  expect(await paused()).toBe(true);
  await page.locator("#hero").getByRole("button", { name: "Play background video" }).click();
  await expect.poll(paused).toBe(false);
});

test("introduction links are in the tab order before their reveal", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(500);
  await page.locator("#hero button").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#intro a").first()).toBeFocused();
});

test.describe("section links", () => {
  /** Distance from the section's top to the bottom of the fixed header. */
  const gap = () =>
    document.querySelector("#sectors")!.getBoundingClientRect().top -
    document.querySelector("header")!.getBoundingClientRect().bottom;

  for (const delay of [0, 120, 250]) {
    test(`double click ${delay} ms apart lands on the section`, async ({ page }) => {
      await page.goto("/en");
      await page.waitForTimeout(1300);
      const link = page.locator("#hero a[href*='#sectors']");
      await link.click();
      if (delay) await page.waitForTimeout(delay);
      await link.click();
      await page.waitForTimeout(2000);
      expect(Math.abs(await page.evaluate(gap))).toBeLessThan(4);
      await expect(page).toHaveURL(/#sectors$/);
    });
  }

  test("the same link works again after scrolling away, and frees the wheel", async ({
    page,
  }) => {
    await page.goto("/en");
    await page.waitForTimeout(1300);
    const link = page.locator("#hero a[href*='#sectors']");
    await link.click();
    await page.waitForTimeout(1900);
    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(1300);
    const top = () => document.querySelector("#sectors")!.getBoundingClientRect().top;
    expect(await page.evaluate(top)).toBeLessThan(-480);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(600);
    await link.click();
    await page.waitForTimeout(1900);
    expect(Math.abs(await page.evaluate(gap))).toBeLessThan(4);
  });

  test("the menu on a narrow desktop window opens a page at its top", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto("/en");
    await page.waitForTimeout(1300);
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "News" }).click();
    await expect(page).toHaveURL(/\/en\/news$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("h1:visible")).toHaveText(/News/);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    // The menu gave the wheel back.
    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(400);
  });
});

test("reloading partway down the hero does not move the page", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1200);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 450);
  await page.waitForTimeout(1300);
  const before = await page.evaluate(() => scrollY);
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await page.waitForTimeout(1300);
  }
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(3);
});

test("a modifier key does not cut a scroll short", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1300);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 1000);
  await page.waitForTimeout(120);
  await page.keyboard.press("Shift");
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(980);
});

test("only the visible page's video plays after a language switch", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1200);
  await page.locator("header a[href*='/ar']").first().click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.waitForTimeout(1000);
  const playing = await page.evaluate(
    () => Array.from(document.querySelectorAll("video")).filter((v) => !v.paused).length,
  );
  expect(playing).toBe(1);
});
