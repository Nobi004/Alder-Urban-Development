import { expect, test, type Page } from "@playwright/test";

const SECTIONS = [
  "hero",
  "intro",
  "food-supply-chain",
  "hospitality",
  "fuel-stations",
  "why-alder",
  "news",
  "careers",
  "contact",
];

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    // GSAP reports missing targets and bad plugins as warnings.
    const gsapWarning =
      message.type() === "warning" && /gsap|scrolltrigger/i.test(message.text());
    if (message.type() === "error" || gsapWarning) errors.push(message.text());
  });
  return errors;
}

/** Scroll the whole page in steps, the way a visitor would. */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(60);
  }
}

for (const locale of ["en", "ar"]) {
  test.describe(locale, () => {
    test("scrolls through with no errors or sideways overflow", async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(`/${locale}`);
      await scrollThrough(page);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(errors).toEqual([]);
    });

    test("reduced motion shows every heading and starts no animation", async ({
      browser,
    }) => {
      const context = await browser.newContext({ reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(`/${locale}`);
      await page.waitForLoadState("networkidle");
      const hidden = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>("main h1, main h2, main p"))
          .filter((element) => {
            for (let node: HTMLElement | null = element; node; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.opacity === "0" || style.visibility === "hidden") return true;
            }
            return false;
          })
          .map((element) => element.textContent),
      );
      expect(hidden).toEqual([]);
      expect(await page.locator(".pin-spacer").count()).toBe(0);
      expect(
        await page.evaluate(() =>
          Array.from(document.querySelectorAll("video")).every((v) => v.paused),
        ),
      ).toBe(true);
      await context.close();
    });

    test("is readable with JavaScript off", async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`/${locale}`);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("#contact-title")).toBeVisible();
      await context.close();
    });
  });
}
