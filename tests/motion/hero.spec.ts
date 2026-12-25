import { expect, test } from "@playwright/test";

const ribbonX = () => {
  const track = document.querySelector<HTMLElement>("#hero + div [style*='translate3d']");
  return track ? new DOMMatrix(getComputedStyle(track).transform).m41 : null;
};

for (const locale of ["en", "ar"]) {
  test(`${locale}: headline is read once, as whole words`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const name = locale === "en" ? "Food. Hospitality. Fuel." : "الأغذية الضيافة الوقود";
    await expect(page.getByRole("heading", { level: 1, name, exact: true })).toHaveCount(1);
    // Arabic letters join, so words must stay whole.
    if (locale === "ar") await expect(page.locator("h1 .motion-rise")).toHaveCount(3);
  });

  test(`${locale}: frame closes on scroll and reopens at the top`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await page.waitForTimeout(1500);
    const clip = () =>
      page.locator("[data-hero-frame]").evaluate((el) => getComputedStyle(el).clipPath);
    const firstLineX = () =>
      page
        .locator("[data-line-wrap]")
        .first()
        .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(1500);
    expect(await clip()).toMatch(/inset\([1-9]/);
    // The first word drifts toward the inline start: left in English, right in Arabic.
    const x = await firstLineX();
    if (locale === "en") expect(x).toBeLessThan(-10);
    else expect(x).toBeGreaterThan(10);
    await page.mouse.wheel(0, -900);
    await page.waitForTimeout(1500);
    expect(await clip()).toMatch(/^inset\(0(px|%)?( |\)| round)/);
  });

  test(`${locale}: ribbon moves, and stops when paused`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const button = page.locator("#hero + div button");
    await button.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    const a = await page.evaluate(ribbonX);
    await page.waitForTimeout(400);
    expect(await page.evaluate(ribbonX)).not.toBe(a);
    const before = await button.getAttribute("aria-label");
    await button.click();
    expect(await button.getAttribute("aria-label")).not.toBe(before);
    await page.waitForTimeout(100);
    const paused = await page.evaluate(ribbonX);
    await page.waitForTimeout(400);
    expect(await page.evaluate(ribbonX)).toBe(paused);
  });
}

test("a clicked menu link glides and lands on its section", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1500);
  // One sample per painted frame, so a jump that reaches the screen is caught.
  await page.evaluate(() => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const sample = () => {
      seen.push(window.scrollY);
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.locator("header nav a[href*='#hospitality']").click();
  await page.waitForTimeout(1800);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  await page.waitForTimeout(600);
  const top = await page
    .locator("#hospitality")
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(-2);
  expect(top).toBeLessThan(200);
  // Glide, not jump: several distinct positions on the way, never backwards.
  expect(new Set(seen.map(Math.round)).size).toBeGreaterThan(8);
  expect(seen).toEqual([...seen].sort((a, b) => a - b));
});

test("keyboard scrolling and the skip link work", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1200);
  await page.keyboard.press("Tab");
  await expect(page.locator("a[href='#main']")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("End");
  await page.waitForTimeout(800);
  const gap = await page.evaluate(
    () => document.documentElement.scrollHeight - innerHeight - scrollY,
  );
  expect(gap).toBeLessThan(5);
});

test("page does not scroll behind the open menu", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto("/en");
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.mouse.move(500, 400);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  await page.mouse.wheel(0, 800);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300);
});

test("switching language mid-scroll leaves nothing behind", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(700);
  await page.locator("header a[href*='/ar']").first().click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.waitForTimeout(800);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(1500);
  // Next.js keeps the previous page in the DOM, hidden.
  await expect(page.locator("h1:visible")).toHaveCount(1);
  await expect(page.locator("h1:visible")).toContainText("الأغذية");
  expect(
    await page.locator("[data-hero-frame]:visible").evaluate((el) => getComputedStyle(el).clipPath),
  ).toMatch(/none|^inset\(0/);
  expect(errors).toEqual([]);
});
