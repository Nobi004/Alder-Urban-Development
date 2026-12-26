import { expect, test, type Page } from "@playwright/test";

/** The page must look finished with no backend, so demo content fills it. */

const SIZES = [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
];

/** Every element that paints text of its own. Runs in the page. */
const texts = () =>
  Array.from(document.querySelectorAll<HTMLElement>("header *, main *, footer *")).filter(
    (el) =>
      el.checkVisibility() &&
      !el.closest(".sr-only, [aria-hidden=true]") &&
      Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim()),
  );

const SECTOR_PAGES = ["food-supply-chain", "hospitality", "fuel-stations"].map(
  (sector) => `en/sectors/${sector}`,
);

const COMPANY_PAGES = [
  "about",
  "news",
  "news/a-second-cold-store",
  "careers",
  "careers/demo-fleet-planner",
  "contact",
  "privacy",
].map((page) => `en/${page}`);

/** `address` is a language, or a page below it. */
async function openStill(page: Page, address: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/${address}`);
  await page.waitForTimeout(500);
}

for (const locale of ["en", "ar"]) {
  test(`${locale}: news, roles, figures and contact details are filled in`, async ({ page }) => {
    await openStill(page, locale);
    await expect(page.locator("#news article")).toHaveCount(3);
    await expect(page.locator("#news article img")).toHaveCount(3);
    await expect(page.locator("#news time")).toHaveCount(3);
    await expect(page.locator("#careers li")).toHaveCount(5);
    await expect(page.locator("#intro dl > div")).toHaveCount(4);
    await expect(page.locator("#contact dl > div")).toHaveCount(4);
    await expect(page.locator("footer dl > div")).toHaveCount(4);
    // Nothing empty, and no message key shown instead of its text.
    const bad = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main :is(h1,h2,h3,h4,p,li,dt,dd,a), footer :is(p,li,dt,dd,a)"))
        .filter((el) => {
          const text = el.textContent?.trim() ?? "";
          return (!text && !el.querySelector("img")) || /\b(Home|Nav|Footer|Demo)\.[a-z]/.test(text);
        })
        .map((el) => el.outerHTML.slice(0, 120)),
    );
    expect(bad).toEqual([]);
  });

  test(`${locale}: the hero footage plays on`, async ({ page }) => {
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto(`/${locale}`);
      const state = () =>
        page
          .locator("#hero video")
          .evaluate((v: HTMLVideoElement) => (v.error || v.paused ? -1 : v.currentTime));
      await expect.poll(state).toBeGreaterThan(1);
    }
  });

  test(`${locale}: links and buttons lead somewhere`, async ({ page }) => {
    await openStill(page, locale);
    const dead = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))
        .filter((a) => a.origin === location.origin && a.hash)
        .filter((a) => !document.getElementById(a.hash.slice(1)))
        .map((a) => a.getAttribute("href")),
    );
    expect(dead).toEqual([]);
  });

  test(`${locale}: no text is smaller than 13px`, async ({ page }) => {
    test.slow();
    // One sector page stands for all three: they share their parts.
    const addresses = [
      locale,
      `${locale}/sectors/hospitality`,
      ...COMPANY_PAGES.map((address) => address.replace("en", locale)),
    ];
    for (const [size, address] of addresses.flatMap((address) =>
      SIZES.map((size) => [size, address] as const),
    )) {
      await page.setViewportSize(size);
      await openStill(page, address);
      const small = await page.evaluate(
        `(${texts})().filter((el) => parseFloat(getComputedStyle(el).fontSize) < 13).map((el) => el.textContent)`,
      );
      expect(small).toEqual([]);
    }
  });
}

for (const address of ["en", ...SECTOR_PAGES, ...COMPANY_PAGES]) {
  test(`/${address}: text on plain backgrounds has enough contrast`, async ({ page }) => {
    await openStill(page, address);
    const weak = await page.evaluate(`(() => {
      const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const rgba = (colour) => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = colour;
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3]));
      const light = (c) => {
        const [r, g, b] = c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return (${texts})().flatMap((el) => {
        let node = el;
        let back = rgba("transparent");
        while (node && back[3] < 1) {
          // Floating over a picture, like the header: no plain background to measure.
          if (/fixed|absolute/.test(getComputedStyle(node).position)) return [];
          back = rgba(getComputedStyle(node).backgroundColor);
          node = node.parentElement;
        }
        if (back[3] < 1) return [];
        const style = getComputedStyle(el);
        const [a, b] = [light(over(rgba(style.color), back)), light(back.slice(0, 3))];
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const need = parseFloat(style.fontSize) >= 24 ? 3 : 4.5;
        return ratio < need ? [el.textContent.slice(0, 40) + " " + ratio.toFixed(2)] : [];
      });
    })()`);
    expect(weak).toEqual([]);
  });
}

test("demo content is announced and kept out of search engines", async ({ page }) => {
  await openStill(page, "en");
  await expect(page.locator("footer")).toContainText("this site shows sample content");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
