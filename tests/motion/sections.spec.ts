import { expect, test } from "@playwright/test";

for (const locale of ["en", "ar"]) {
  test(`${locale}: gallery follows its buttons and the arrow keys`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const gallery = page.locator("#food-supply-chain figure");
    await gallery.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const [previous, next] = [gallery.locator("button").first(), gallery.locator("button").last()];
    const shown = () =>
      gallery.evaluate((el) => {
        const frame = el.querySelector("[data-cursor-label-target]")!.getBoundingClientRect();
        const images = Array.from(el.querySelectorAll("img"));
        return images.findIndex((img) => {
          const box = img.getBoundingClientRect();
          const middle = box.left + box.width / 2;
          return middle > frame.left && middle < frame.right;
        });
      });
    expect(await shown()).toBe(0);
    await next.click();
    await page.waitForTimeout(1000);
    expect(await shown()).toBe(1);
    // The key follows the eye: "next" is to the left in Arabic.
    await page.keyboard.press(locale === "en" ? "ArrowRight" : "ArrowLeft");
    await page.waitForTimeout(1000);
    expect(await shown()).toBe(2);
    await next.click();
    await page.waitForTimeout(1000);
    expect(await shown()).toBe(0);
    await previous.click();
    await page.waitForTimeout(1000);
    expect(await shown()).toBe(2);
  });

  test(`${locale}: closing headline is all gold at the end of the page`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await page.waitForTimeout(800);
    await page.evaluate(() =>
      scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
    );
    await page.waitForTimeout(1500);
    const cut = await page.locator("#contact-title [data-gold-line]").evaluateAll((lines) =>
      lines.map((line) => {
        const match = getComputedStyle(line).clipPath.match(/inset\(([^)]*)\)/);
        // `inset(top right bottom left)`: nothing may be cut off either side.
        const [, right = "0", , left = right] = match ? match[1].split(" ") : [];
        return Math.max(parseFloat(right), parseFloat(left));
      }),
    );
    expect(cut.length).toBeGreaterThan(0);
    expect(Math.max(...cut)).toBeLessThanOrEqual(0.5);
  });
}

test("gallery can be dragged", async ({ page }) => {
  await page.goto("/en");
  const frame = page.locator("#food-supply-chain [data-cursor-label-target]");
  await frame.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);
  const box = (await frame.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(1500);
  await expect(page.locator("#food-supply-chain figcaption p")).not.toHaveText("Image 1 of 3");
});

test("hospitality door opens completely and closes again", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1000);
  const film = page.locator("#hospitality video").locator("..");
  const clip = () => film.evaluate((el) => getComputedStyle(el).clipPath);
  const goTo = async (screens: number) => {
    await page.locator("#hospitality").evaluate((el, s) => {
      scrollTo({
        top: el.getBoundingClientRect().top + scrollY + s * innerHeight,
        behavior: "instant",
      });
    }, screens);
    await page.waitForTimeout(1200);
  };
  await goTo(0.1);
  expect(await clip()).toMatch(/inset\([1-9]/);
  await goTo(0.55);
  expect(await clip()).toMatch(/^none$|^inset\(0(px|%)?\)$/);
  await goTo(0.1);
  expect(await clip()).toMatch(/inset\([1-9]/);
});

test("closing headline is all gold after its menu link", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await page.locator('header a[href$="#contact"]').first().click();
  await page.waitForTimeout(2500);
  const hidden = await page.locator("#contact-title [data-gold-line]").evaluateAll((lines) =>
    lines.map((line) => parseFloat(getComputedStyle(line).clipPath.split(" ")[1] ?? "0")),
  );
  expect(Math.max(...hidden)).toBeLessThanOrEqual(0.5);
});

test("sector preview never covers the sector list", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1000);
  const row = page.locator("[data-intro-item]").nth(1);
  await row.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await row.hover();
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + box.height - 10, { steps: 4 });
  await page.waitForTimeout(1200);
  const frame = await page
    .locator("[data-intro-item]")
    .first()
    .evaluate((item) => {
      const preview = item.closest("ul")!.parentElement!.querySelector("[aria-hidden] img")!
        .parentElement!.parentElement!;
      return {
        top: preview.getBoundingClientRect().top,
        opacity: Number(getComputedStyle(preview).opacity),
      };
    });
  expect(frame.opacity).toBeGreaterThan(0.9);
  expect(frame.top).toBeGreaterThanOrEqual(box.y + box.height);
});

test("header leaves on the way down, returns on the way up and on focus", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1300);
  const bottom = () => page.locator("header").evaluate((el) => el.getBoundingClientRect().bottom);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 1600);
  await page.waitForTimeout(1500);
  expect(await bottom()).toBeLessThanOrEqual(1);
  await page.mouse.wheel(0, -60);
  await page.waitForTimeout(1000);
  expect(await bottom()).toBeGreaterThan(75);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(1500);
  expect(await bottom()).toBeLessThanOrEqual(1);
  await page.locator("header a").first().focus();
  await page.waitForTimeout(700);
  expect(await bottom()).toBeGreaterThan(75);
});

for (const mode of ["reduced motion", "no JavaScript"]) {
  test(`sector lists are complete with ${mode}`, async ({ browser }) => {
    const context = await browser.newContext(
      mode === "no JavaScript" ? { javaScriptEnabled: false } : { reducedMotion: "reduce" },
    );
    const page = await context.newPage();
    await page.goto("/en");
    for (const text of ["Distribution & Logistics", "Vehicle Services", "Executive Suite"]) {
      await expect(page.locator("main").getByText(text, { exact: true }).first()).toBeVisible();
    }
    // Rows sit below one another instead of overlapping.
    for (const section of ["#food-supply-chain", "#fuel-stations"]) {
      const rows = page.locator(`${section} li:has([data-row-light])`);
      const tops = await rows.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
      expect(tops.length).toBeGreaterThanOrEqual(3);
      for (let i = 1; i < tops.length; i++) expect(tops[i]).toBeGreaterThan(tops[i - 1] + 20);
    }
    await context.close();
  });
}

test("a link in the menu moves keyboard focus to its section", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await page.locator("header button[aria-haspopup]").click();
  await page.waitForTimeout(1200);
  await page.locator('[role="dialog"] a[href$="#food-supply-chain"]').focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("food-supply-chain");
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => Boolean(document.activeElement?.closest("#food-supply-chain"))),
  ).toBe(true);
});

test("section footage can be paused and stays paused", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1000);
  const section = page.locator("#fuel-stations");
  const button = section.getByRole("button", { name: "Pause background video" });
  await button.scrollIntoViewIfNeeded();
  const paused = () => section.locator("video").evaluate((v: HTMLVideoElement) => v.paused);
  await expect.poll(paused).toBe(false);
  await button.click();
  expect(await paused()).toBe(true);
  // Leaving and coming back must not restart it.
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(800);
  await section.getByRole("button", { name: "Play background video" }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  expect(await paused()).toBe(true);
});

for (const locale of ["en", "ar"]) {
  test(`${locale}: doubled text fits a phone`, async ({ playwright, baseURL }) => {
    // The browser's own text size setting, not a changed page.
    const browser = await playwright.chromium.launch({
      channel: "chrome",
      args: ["--blink-settings=defaultFontSize=32"],
    });
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    await page.goto(`${baseURL}/${locale}`);
    await page.waitForTimeout(1500);
    expect(
      await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)),
    ).toBe(32);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    await browser.close();
  });
}

test("switching language keeps the visitor's place", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await page.locator("#hospitality").evaluate((el) =>
    scrollTo({
      top: el.getBoundingClientRect().top + scrollY + innerHeight * 0.7,
      behavior: "instant",
    }),
  );
  await page.waitForTimeout(800);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, -60);
  await page.waitForTimeout(900);
  await page.locator('header a[hreflang="ar"]:visible').click();
  await page.waitForURL("**/ar");
  await page.waitForTimeout(1500);
  const place = await page.locator("#hospitality:visible").evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { top: box.top, bottom: box.bottom, screen: innerHeight };
  });
  expect(place.top).toBeLessThan(place.screen / 2);
  expect(place.bottom).toBeGreaterThan(place.screen / 2);
});

test("scroll effects are right after resizing down and back", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  await page.waitForTimeout(1000);
  await page.locator("#hospitality h3").first().evaluate((el) =>
    scrollTo({
      top: el.getBoundingClientRect().top + scrollY - innerHeight,
      behavior: "instant",
    }),
  );
  await page.waitForTimeout(1000);
  await page.setViewportSize({ width: 900, height: 900 });
  await page.waitForTimeout(1200);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(1500);
  // The first room card has not been covered yet, so it is full size.
  const scale = await page
    .locator("#hospitality h3")
    .first()
    .evaluate((el) => {
      const card = el.closest("li") as HTMLElement;
      return Math.min(
        ...[card, ...Array.from(card.querySelectorAll<HTMLElement>("*"))]
          .filter((node) => node.offsetWidth > card.offsetWidth * 0.95)
          .map((node) => node.getBoundingClientRect().width / node.offsetWidth),
      );
    });
  expect(scale).toBeGreaterThan(0.995);
});
