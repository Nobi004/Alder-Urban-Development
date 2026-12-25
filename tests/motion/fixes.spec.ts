import { expect, test } from "@playwright/test";

/** Regression tests for problems found when the hero was reviewed. */

for (const locale of ["en", "ar"]) {
  for (const mode of ["reduced motion", "no JavaScript"]) {
    test(`${locale}: every ribbon name is on screen with ${mode}`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width: 375, height: 812 },
        ...(mode === "no JavaScript"
          ? { javaScriptEnabled: false }
          : { reducedMotion: "reduce" as const }),
      });
      const page = await context.newPage();
      await page.goto(`/${locale}`);
      const names =
        locale === "en"
          ? ["Food Supply Chain", "Hospitality", "Fuel Stations"]
          : ["سلسلة إمداد الأغذية", "الضيافة", "محطات الوقود"];
      for (const name of names) {
        const box = await page
          .locator("#hero + div")
          .getByText(name, { exact: true })
          .first()
          .boundingBox();
        expect(box?.x).toBeGreaterThanOrEqual(0);
        expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(375);
      }
      await context.close();
    });
  }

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
  await page.locator("#hero + div button").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#intro a").first()).toBeFocused();
});

test.describe("section links", () => {
  /** Distance from the section's top to the bottom of the fixed header. */
  const gap = () =>
    document.querySelector("#hospitality")!.getBoundingClientRect().top -
    document.querySelector("header")!.getBoundingClientRect().bottom;

  for (const delay of [0, 120, 250]) {
    test(`double click ${delay} ms apart lands on the section`, async ({ page }) => {
      await page.goto("/en");
      await page.waitForTimeout(1300);
      const link = page.locator("header nav a[href*='#hospitality']");
      await link.click();
      if (delay) await page.waitForTimeout(delay);
      await link.click();
      await page.waitForTimeout(2000);
      expect(Math.abs(await page.evaluate(gap))).toBeLessThan(4);
      await expect(page).toHaveURL(/#hospitality$/);
    });
  }

  test("the same link works again after scrolling away, and frees the wheel", async ({
    page,
  }) => {
    await page.goto("/en");
    await page.waitForTimeout(1300);
    const link = page.locator("header nav a[href*='#hospitality']");
    await link.click();
    await page.waitForTimeout(1900);
    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(1300);
    const top = () => document.querySelector("#hospitality")!.getBoundingClientRect().top;
    expect(await page.evaluate(top)).toBeLessThan(-480);
    // Scrolling down hid the header; a small scroll up brings the link back.
    await page.mouse.wheel(0, -40);
    await page.waitForTimeout(1000);
    await link.click();
    await page.waitForTimeout(1900);
    expect(Math.abs(await page.evaluate(gap))).toBeLessThan(4);
  });

  test("work from the menu on a narrow desktop window", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto("/en");
    await page.waitForTimeout(1300);
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Hospitality" }).click();
    await page.waitForTimeout(2200);
    expect(Math.abs(await page.evaluate(gap))).toBeLessThan(4);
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
