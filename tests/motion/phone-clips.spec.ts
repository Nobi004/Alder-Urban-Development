import { expect, test, type Page } from "@playwright/test";

/*
 * Two iPhone rules, imitated in Chrome: a video loads no picture before it is asked
 * to play, and one saving power refuses to play until the visitor taps.
 */

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

/** Without `play()`, the page never hears that a picture has loaded. */
const noPictureBeforePlay = () => {
  const asked = new WeakSet<EventTarget>();
  const { play } = HTMLMediaElement.prototype;
  HTMLMediaElement.prototype.play = function () {
    asked.add(this);
    return play.call(this);
  };
  for (const name of ["loadeddata", "canplay", "canplaythrough"]) {
    addEventListener(name, (event) => asked.has(event.target!) || event.stopImmediatePropagation(), true);
  }
};

/** `play()` works only while a tap is handled. */
const noPlayWithoutTap = () => {
  let tapped = false;
  const { play } = HTMLMediaElement.prototype;
  HTMLMediaElement.prototype.play = function () {
    return tapped ? play.call(this) : Promise.reject(new DOMException("Tap first", "NotAllowedError"));
  };
  for (const name of ["touchend", "click"]) {
    addEventListener(
      name,
      () => {
        tapped = true;
        setTimeout(() => (tapped = false));
      },
      true,
    );
  }
};

/** Puts the element's top at a share of the screen, the way a scroll would. */
async function bring(page: Page, selector: string, share: number) {
  await page.locator(selector).first().evaluate((el, s) => {
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - s * innerHeight, behavior: "instant" });
  }, share);
}

/** Clips under `selector` that move and can be seen. */
const moving = (page: Page, selector: string) =>
  page.locator(`${selector} video`).evaluateAll(
    (all) =>
      (all as HTMLVideoElement[]).filter((v) => v.currentTime > 0 && getComputedStyle(v).opacity === "1").length,
  );

for (const locale of ["en", "ar"]) {
  test(`${locale}: clips start on a phone that loads no picture before playing`, async ({ page }) => {
    test.slow();
    await page.addInitScript(noPictureBeforePlay);
    await page.goto(`/${locale}`);
    for (const [selector, share] of [
      ["#hero", 0],
      ["[data-sector-card]", 0.4],
      ["#journey", -0.2],
      ["#food-supply-chain figure", 0.2],
      ["#hospitality", 0.2],
      ["#fuel-stations [data-shot]", 0.3],
    ] as const) {
      await bring(page, selector, share);
      await expect.poll(() => moving(page, selector.split(" [")[0]), { message: selector }).toBeGreaterThan(0);
    }
    await page.goto(`/${locale}/sectors/fuel-stations`);
    await expect.poll(() => moving(page, "main > section:first-of-type")).toBeGreaterThan(0);
    await bring(page, "[data-service] video", 0.3);
    await expect.poll(() => moving(page, "[data-service]")).toBeGreaterThan(0);
  });
}

test("a phone that refuses to play starts the footage on a tap", async ({ page }) => {
  await page.addInitScript(noPlayWithoutTap);
  await page.goto("/en");
  await page.waitForTimeout(1500);
  expect(await moving(page, "#hero")).toBe(0);
  await page.touchscreen.tap(20, 300);
  await expect.poll(() => moving(page, "#hero")).toBe(1);

  await bring(page, "#food-supply-chain figure", 0.2);
  const strip = page.locator("#food-supply-chain figure");
  const play = strip.getByRole("button", { name: /^play/i });
  await expect(play).toBeVisible();
  expect(await moving(page, "#food-supply-chain figure")).toBe(0);
  await play.tap();
  await expect.poll(() => moving(page, "#food-supply-chain figure")).toBe(1);
  await expect(strip.getByRole("button", { name: /^pause/i })).toBeVisible();
});

test("a tap does not start footage the visitor has paused", async ({ page }) => {
  await page.addInitScript(noPlayWithoutTap);
  await page.goto("/en");
  await page.waitForTimeout(1500);
  await page.locator("#hero").getByRole("button", { name: "Pause background video" }).tap();
  await page.touchscreen.tap(20, 300);
  await page.waitForTimeout(700);
  expect(await moving(page, "#hero")).toBe(0);
});
