import { expect, test, type Page } from "@playwright/test";

/** Regression tests for problems found when the finished site was checked. */

const LOCALES = ["en", "ar"] as const;

const jump = (page: Page, y: number) =>
  page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);

/** Put the top of an element at the top of the screen, plus `extra` pixels. */
const jumpTo = (page: Page, selector: string, extra = 0) =>
  page.locator(selector).evaluate(
    (el, by) => scrollTo({ top: el.getBoundingClientRect().top + scrollY + by, behavior: "instant" }),
    extra,
  );

// --- Phone menu -------------------------------------------------------------

test("the phone menu stays closed after switching language there and back", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  await page.waitForTimeout(800);
  const locked = () => page.evaluate(() => document.body.style.overflow);
  for (const [language, dir] of [["ar", "rtl"], ["en", "ltr"]]) {
    await page.locator("header button[aria-haspopup=dialog]:visible").click();
    await page.locator(`[role=dialog]:visible a[hreflang=${language}]`).click();
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await page.waitForTimeout(1200);
    await expect(page.locator("[role=dialog]:visible")).toHaveCount(0);
    expect(await locked()).toBe("");
  }
  await page.mouse.move(180, 400);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
});

test("the browser's back button does not leave the phone menu open", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  await page.waitForTimeout(800);
  const menu = page.locator("header button[aria-haspopup=dialog]:visible");
  await menu.click();
  await page.locator("[role=dialog]:visible a[hreflang=ar]").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.waitForTimeout(800);
  await menu.click();
  await expect(page.locator("[role=dialog]:visible")).toHaveCount(1);
  await page.goBack();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.goForward();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.waitForTimeout(800);
  await expect(page.locator("[role=dialog]:visible")).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
});

// --- Header -----------------------------------------------------------------

/** Whether any of the header is on screen. */
const headerShown = (page: Page) =>
  page.locator("header:visible").evaluate((el) => el.getBoundingClientRect().bottom > 1);

async function readDown(page: Page) {
  await page.mouse.move(180, 400);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(120);
  }
}

test("the header leaves after a mouse click in it, and returns for the keyboard", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1300);
  // Leaves focus on the button.
  await page.getByRole("button", { name: "Sectors" }).click();
  await page.mouse.click(640, 700);
  await page.getByRole("button", { name: "Sectors" }).click();
  await readDown(page);
  await expect.poll(() => headerShown(page)).toBe(false);
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("header")))).toBe(true);
  await expect.poll(() => headerShown(page)).toBe(true);
});

test("the header leaves after the phone menu was used", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  await page.waitForTimeout(1300);
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "Close navigation menu" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await readDown(page);
  await expect.poll(() => headerShown(page)).toBe(false);
});

// --- Clips ------------------------------------------------------------------

test("a film shot that fails is not asked for on every scroll", async ({ page }) => {
  const asked = new Map<string, number>();
  await page.route("**/film-*.mp4", (route) => {
    const name = route.request().url().split("/").pop()!;
    asked.set(name, (asked.get(name) ?? 0) + 1);
    return route.abort();
  });
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await jumpTo(page, "#journey", 50);
  await page.waitForTimeout(600);
  for (let i = 0; i < 20; i++) {
    await jumpTo(page, "#journey", 50 + i * 10);
    await page.waitForTimeout(60);
  }
  expect(asked.size).toBeGreaterThan(0);
  expect(Math.max(...asked.values())).toBeLessThanOrEqual(2);
  // The still holds the place.
  const layer = page.locator("#journey [data-film-shot]").first();
  await expect(layer.locator("video")).toHaveCSS("opacity", "0");
  await expect(layer.locator("img")).toBeVisible();
});

/** Counts the shots kept in memory. */
const countShots = (page: Page) =>
  page.addInitScript(() => {
    const live = new Set<string>();
    Object.assign(window, { liveShots: live });
    const { createObjectURL, revokeObjectURL } = URL;
    URL.createObjectURL = (blob: Blob) => {
      const url = createObjectURL.call(URL, blob);
      live.add(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      live.delete(url);
      revokeObjectURL.call(URL, url);
    };
  });
const liveShots = (page: Page) =>
  page.evaluate(() => (window as unknown as { liveShots: Set<string> }).liveShots.size);

test("the shots of a page are given back when it is left, and play again on return", async ({ page }) => {
  test.slow();
  await countShots(page);
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await jumpTo(page, "#journey", 100);
  const film = page.locator("#journey video").first();
  const playing = () => film.evaluate((v: HTMLVideoElement) => !v.paused && v.style.opacity === "1" && v.currentTime > 0);
  await expect.poll(playing).toBe(true);
  expect(await liveShots(page)).toBeGreaterThanOrEqual(2);
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).evaluate((a: HTMLElement) => a.click());
  await expect(page).toHaveURL(/privacy$/);
  // This page has none of its own.
  await expect.poll(() => liveShots(page)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/en$/);
  await page.waitForTimeout(800);
  await jumpTo(page, "#journey", 100);
  await expect.poll(playing).toBe(true);
});

test("a shot that arrives after its page was left does not start", async ({ page }) => {
  await countShots(page);
  await page.route("**/film-*.mp4", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue().catch(() => undefined);
  });
  await page.goto("/en");
  await page.waitForTimeout(1000);
  const asked = page.waitForRequest(/film-.*\.mp4/);
  await jumpTo(page, "#journey", 100);
  await asked;
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).evaluate((a: HTMLElement) => a.click());
  await expect(page).toHaveURL(/privacy$/);
  await page.waitForTimeout(3500);
  expect(
    await page.evaluate(() => [...document.querySelectorAll("video")].filter((v) => !v.paused).length),
  ).toBe(0);
  expect(await liveShots(page)).toBe(0);
});

test("an opening shot paused while it loads is there when it is played", async ({ page }) => {
  await page.route("**/*.mp4", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue();
  });
  await page.goto("/en/about");
  const hero = page.locator("main > section").first();
  await hero.getByRole("button", { name: "Pause background video" }).click();
  await page.waitForFunction(() => document.querySelector("video")!.readyState >= 2);
  await page.waitForTimeout(500);
  const video = hero.locator("video");
  const paused = () => video.evaluate((v: HTMLVideoElement) => v.paused);
  expect(await paused()).toBe(true);
  await hero.getByRole("button", { name: "Play background video" }).click();
  await expect.poll(paused).toBe(false);
  await expect(video).toHaveCSS("opacity", "1");
});

// --- First view -------------------------------------------------------------

for (const locale of LOCALES) {
  test(`${locale}: a headline below the opening is there without scrolling`, async ({ page }) => {
    test.slow();
    for (const address of ["careers", "contact"]) {
      let seen = 0;
      for (const [width, height] of [
        [320, 568], [375, 667], [375, 812], [812, 375], [768, 1024], [1280, 600], [1280, 720], [1280, 800], [1920, 1080],
      ]) {
        await page.setViewportSize({ width, height });
        await page.goto(`/${locale}/${address}`);
        await page.waitForTimeout(1200);
        const lines = await page.locator("main h2 [data-line]").evaluateAll((all) =>
          all
            .filter((el) => el.parentElement!.getBoundingClientRect().top < innerHeight)
            .map((el) => Math.round(el.getBoundingClientRect().top - el.parentElement!.getBoundingClientRect().top)),
        );
        seen += lines.length;
        expect(lines.every((offset) => Math.abs(offset) <= 1), `${address} at ${width}x${height}: ${lines}`).toBe(true);
      }
      expect(seen).toBeGreaterThan(0);
    }
  });
}

test("a headline that a larger window brings on screen shows without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto("/en/careers");
  await page.waitForTimeout(1200);
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.waitForTimeout(1800);
  const hidden = await page.locator("main h2 [data-line]").evaluateAll(
    (all) =>
      all.filter((el) => {
        const mask = el.parentElement!.getBoundingClientRect();
        return mask.top < innerHeight && Math.abs(el.getBoundingClientRect().top - mask.top) > 1;
      }).length,
  );
  expect(hidden).toBe(0);
});

// --- Addresses --------------------------------------------------------------

test("a broken percent code leads to the not found page wherever it is", async ({ request }) => {
  for (const cookie of ["", "alder_session=x"]) {
    for (const [address, target] of [
      ["/en/%E0%A4%A", "/en/not-found"],
      ["/en/%E0%A4%A.html", "/en/not-found"],
      ["/ar/news/%E0%A4%A.html", "/ar/not-found"],
      ["/admin/%E0%A4%A", "/en/not-found"],
      ["/media/%E0%A4%A.jpg", "/en/not-found"],
    ]) {
      const response = await request.get(address, { headers: { cookie } });
      expect(response.status(), address).toBe(404);
      expect(response.url(), address).toContain(target);
    }
  }
});

test("a file with a valid encoded name is still served", async ({ request }) => {
  const response = await request.get("/media/gallery/room%2D1.jpg", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/jpeg");
});

test("the other language is named once, in the page", async ({ request }) => {
  const response = await request.get("/en/about");
  expect(response.headers().link ?? "").not.toContain("hreflang");
  const html = await response.text();
  for (const [language, address] of [["en", "/en/about"], ["ar", "/ar/about"], ["x-default", "/en/about"]]) {
    expect(html).toMatch(new RegExp(`hrefLang="${language}" href="[^"]*${address}"`));
  }
});

// --- Paper ------------------------------------------------------------------

/** What is wrong with the page as it would be printed. */
const paperFaults = () => {
  // Controls, decoration, the caption of the strip's buttons, the "Drag" label
  // and what a narrow screen leaves out.
  const NOT_PRINTED =
    ".sr-only, .hidden, button, .select-none, [data-lit], [data-cursor-label-target] ~ *, figure + [aria-hidden=true]";
  const faults: string[] = [];
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  /** 0 is black, 255 white. */
  const light = (color: string) => {
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b] = canvas.getImageData(0, 0, 1, 1).data;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const el of document.querySelectorAll<HTMLElement>("main *, footer *")) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    if (!own || el.closest(NOT_PRINTED)) continue;
    const name = el.textContent!.trim().slice(0, 40);
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) {
      faults.push(`hidden: ${name}`);
      continue;
    }
    if (light(getComputedStyle(el).color) > 90) faults.push(`pale: ${name}`);
    const box = el.getBoundingClientRect();
    const mask = el.closest("[data-line-wrap]")?.getBoundingClientRect();
    if (mask && box.top > mask.bottom - 2) faults.push(`out of its mask: ${name}`);
    if (box.right < 1 || box.left > innerWidth) faults.push(`beside the page: ${name}`);
  }
  if ([...document.querySelectorAll("body > header, video")].some((el) => el.checkVisibility())) {
    faults.push("fixed or moving parts");
  }
  return faults;
};

for (const locale of LOCALES) {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`${locale}: every page prints complete, motion ${reducedMotion}`, async ({ page }) => {
      test.slow();
      await page.emulateMedia({ reducedMotion });
      for (const [address, most] of [["", 16], ["/sectors/hospitality", 9], ["/about", 6], ["/careers", 6], ["/contact", 5]] as const) {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(`/${locale}${address}`);
        await page.waitForTimeout(1200);
        // From the top, and from the middle, where the effects are half done.
        for (const share of [0, 0.5]) {
          await jump(page, share * (await page.evaluate(() => document.documentElement.scrollHeight)));
          await page.waitForTimeout(700);
          await page.setViewportSize({ width: 690, height: 1015 });
          await page.emulateMedia({ media: "print", reducedMotion });
          expect(await page.evaluate(paperFaults), `${address || "home"} from ${share}`).toEqual([]);
          const pdf = await page.pdf({ format: "A4", preferCSSPageSize: false });
          const sheets = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
          expect(sheets, `${address || "home"}: sheets`).toBeLessThanOrEqual(most);
          await page.emulateMedia({ media: "screen", reducedMotion });
          await page.setViewportSize({ width: 1280, height: 800 });
        }
      }
    });
  }
}
