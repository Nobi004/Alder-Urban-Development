import { expect, test, type Page } from "@playwright/test";

/** Every page below the homepage and the menus that lead to them, without a backend. */

const SECTORS = ["food-supply-chain", "hospitality", "fuel-stations"];
const path = (locale: string, sector: string) => `/${locale}/sectors/${sector}`;

const COMPANY = [
  "about",
  "news",
  "news/a-second-cold-store",
  "careers",
  "careers/demo-fleet-planner",
  "contact",
  "privacy",
  "terms",
];
const PAGES = [...SECTORS.map((sector) => `sectors/${sector}`), ...COMPANY];

/** Collects what the browser complains about. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (m) => /error|warning/.test(m.type()) && problems.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  return problems;
}

/** Scrolls through the page, so everything that waits for the screen runs. */
async function walk(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(120);
  }
}

for (const locale of ["en", "ar"]) {
  for (const address of PAGES) {
    test(`${locale}: ${address} opens complete, on a desktop and a phone`, async ({ page }) => {
      const problems = watch(page);
      for (const width of [1280, 375]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}/${address}`);
        await page.waitForTimeout(800);
        await walk(page);
        await expect(page.locator("h1")).toHaveCount(1);
        const found = await page.evaluate(() => {
          const all = <T extends Element>(q: string) => Array.from(document.querySelectorAll<T>(q));
          const levels = all("main :is(h1,h2,h3,h4)").map((h) => Number(h.tagName[1]));
          const ids = all("[id]").map((el) => el.id);
          return {
            // Heading levels never skip a step down.
            skipped: levels.filter((level, i) => i > 0 && level > levels[i - 1] + 1),
            twice: ids.filter((id, i) => ids.indexOf(id) !== i),
            wide: document.documentElement.scrollWidth - window.innerWidth,
            empty: all("main :is(h1,h2,h3,h4,p,li,a:not([aria-hidden]))")
              .filter((el) => {
                const text = el.textContent?.trim() ?? "";
                return !text || /\b(Home|Nav|SectorPages|Pages|Actions|Footer)\.[a-z]/.test(text);
              })
              .map((el) => el.outerHTML.slice(0, 120)),
            broken: all<HTMLImageElement>("main img")
              .filter((img) => img.checkVisibility() && img.complete && !img.naturalWidth)
              .map((img) => img.src),
          };
        });
        expect(found).toEqual({ skipped: [], twice: [], wide: 0, empty: [], broken: [] });
      }
      expect(problems).toEqual([]);
    });
  }

  test(`${locale}: every link of the site leads to a real place`, async ({ page, request }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    const targets = new Set<string>();
    for (const from of [`/${locale}`, ...PAGES.map((address) => `/${locale}/${address}`)]) {
      await page.goto(from);
      const links = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))
          .filter((a) => a.origin === location.origin)
          .map((a) => a.pathname + a.hash),
      );
      links.forEach((link) => targets.add(link));
    }
    for (const address of PAGES) expect(targets).toContain(`/${locale}/${address}`);
    // All six articles and five roles can be reached.
    const below = (list: string) => [...targets].filter((t) => t.startsWith(`/${locale}/${list}/`) && !t.includes("#"));
    expect(below("news")).toHaveLength(6);
    expect(below("careers")).toHaveLength(5);
    const pages = new Map<string, string>();
    for (const target of targets) {
      const [address, hash] = target.split("#");
      if (!pages.has(address)) {
        const response = await request.get(address);
        expect(response.status(), address).toBe(200);
        const html = await response.text();
        // A missing article answers 200 too, with this heading.
        expect(html, address).not.toMatch(/id="not-found/);
        pages.set(address, html);
      }
      if (hash) expect(pages.get(address), target).toContain(`id="${hash}"`);
    }
  });
}

test("the sectors menu works with a keyboard", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1200);
  const button = page.getByRole("button", { name: "Sectors" });
  const links = page.locator("header nav a[href*='/sectors/']");
  await expect(links).toHaveCount(0);
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(links).toHaveCount(3);
  await page.keyboard.press("Tab");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(links).toHaveCount(0);
  await expect(button).toBeFocused();
  // Tabbing past the last link closes it.
  await page.keyboard.press("Enter");
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await expect(links).toHaveCount(0);
});

test("the sectors menu works with a mouse and marks the current page", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(1200);
  const button = page.getByRole("button", { name: "Sectors" });
  const links = page.locator("header nav a[href*='/sectors/']");
  // Pointing opens it; the click that follows does not close it.
  await button.click();
  await expect(links).toHaveCount(3);
  await page.waitForTimeout(500);
  await links.nth(1).hover();
  await page.waitForTimeout(400);
  await links.nth(1).click();
  await expect(page).toHaveURL(/\/en\/sectors\/hospitality$/);
  await expect(page.locator("h1:visible")).toHaveText(/Hospitality/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(links).toHaveCount(0);
  await button.click();
  await expect(links.nth(1)).toHaveAttribute("aria-current", "page");
  await expect(page.locator("header nav [aria-current]")).toHaveCount(1);
  await page.mouse.move(640, 780);
  await expect(links).toHaveCount(0);
});

test("a touch opens and closes the sectors menu", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1366, height: 1024 } });
  const page = await context.newPage();
  await page.goto(`${baseURL}/ar`);
  await page.waitForTimeout(1200);
  const button = page.getByRole("button", { name: "القطاعات" });
  const links = page.locator("header nav a[href*='/sectors/']");
  await button.tap();
  await expect(links).toHaveCount(3);
  await button.tap();
  await expect(links).toHaveCount(0);
  await context.close();
});

test("the phone menu leads to a page, and back returns to the homepage", async ({ page }) => {
  const problems = watch(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Fuel Stations" }).click();
  await expect(page).toHaveURL(/\/en\/sectors\/fuel-stations$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("h1:visible")).toHaveText(/Fuel Stations/);
  await page.waitForTimeout(800);
  await walk(page);
  await page.goBack();
  await expect(page.locator("#hero")).toBeVisible();
  await page.waitForTimeout(800);
  await walk(page);
  expect(problems).toEqual([]);
});

test("a homepage section link works from a sector page", async ({ page }) => {
  await page.goto(path("en", "hospitality"));
  await page.waitForTimeout(1200);
  await page.locator("main nav a[href*='#sectors']").click();
  await expect(page).toHaveURL(/\/en#sectors$/);
  await page.waitForTimeout(2000);
  const top = await page.locator("#sectors").evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs(top)).toBeLessThan(200);
});

test("the button in the opening glides to the services, and questions open", async ({ page }) => {
  await page.goto(path("en", "food-supply-chain"));
  await page.waitForTimeout(1300);
  await page.getByRole("link", { name: "See what we do" }).click();
  await page.waitForTimeout(1900);
  const top = await page.locator("#food-services").evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs(top)).toBeLessThan(200);
  const questions = page.locator("#food-questions details");
  await questions.nth(0).locator("summary").click();
  await expect(questions.nth(0).locator("p")).toBeVisible();
  await questions.nth(1).locator("summary").click();
  await expect(questions.nth(1).locator("p")).toBeVisible();
  // One at a time.
  await expect(questions.nth(0)).not.toHaveAttribute("open");
});

for (const mode of ["reduced motion", "no JavaScript"]) {
  test(`${mode}: a sector page is complete and still`, async ({ browser, baseURL }) => {
    const context = await browser.newContext(
      mode === "reduced motion" ? { reducedMotion: "reduce" } : { javaScriptEnabled: false },
    );
    const page = await context.newPage();
    await page.goto(`${baseURL}${path("en", "fuel-stations")}`);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("#fuel-services [data-service]")).toHaveCount(3);
    await expect(page.locator("#fuel-process [data-stop]")).toHaveCount(4);
    // No clip is loaded: the stills stand in for them.
    expect(await page.locator("video[src]").count()).toBe(0);
    await page.locator("#fuel-questions summary").first().click();
    await expect(page.locator("#fuel-questions details p").first()).toBeVisible();
    await context.close();
  });
}

test("the header marks where the visitor is, also on an article", async ({ page }) => {
  const gold = (name: string) =>
    page
      .locator("header nav")
      .getByRole("link", { name })
      .evaluate((el) => getComputedStyle(el).color);
  await page.goto("/en/news");
  await expect(page.locator("header nav [aria-current=page]")).toHaveText(/News/);
  expect(await gold("News")).not.toBe(await gold("Careers"));
  await page.goto("/en/news/a-second-cold-store");
  await expect(page.locator("header nav [aria-current=page]")).toHaveCount(0);
  expect(await gold("News")).not.toBe(await gold("Careers"));
});

test("a role can be applied for by email, with its name as the subject", async ({ page }) => {
  await page.goto("/en/careers");
  await page.locator("#jobs-roles").getByRole("link", { name: "Fleet Planner" }).click();
  await expect(page.locator("h1:visible")).toHaveText(/Fleet Planner/);
  const href = await page.getByRole("link", { name: "Apply by email" }).getAttribute("href");
  expect(decodeURIComponent(href!)).toBe("mailto:info@example.com?subject=Application: Fleet Planner");
});

test("legal drafts say that they are drafts", async ({ page }) => {
  for (const address of ["privacy", "terms"]) {
    await page.goto(`/en/${address}`);
    await expect(page.locator("main")).toContainText("This is sample text, not legal advice");
  }
});

for (const locale of ["en", "ar"]) {
  for (const address of ["news/nothing", "careers/nothing"]) {
    test(`${locale}: ${address} shows the not found page, hidden from search`, async ({ page }) => {
      await page.goto(`/${locale}/${address}`);
      await expect(page.locator("h1")).toHaveText(
        locale === "en" ? /\w/ : /[\u0600-\u06ff]/,
      );
      await expect(page.locator("main")).toContainText("404");
      await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    });
  }
}
