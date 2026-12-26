import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import { expect, test } from "@playwright/test";

/**
 * Entries as staff type them: names instead of message keys, picture addresses
 * with a version, times without an offset. Works like `published.spec.ts`.
 */
const SITE = "http://127.0.0.1:3219";
const API_PORT = 3221;

/** 01:30 on 21 December in Riyadh. */
const LATE = "2026-12-20T22:30:00";

const SCENES: Record<string, Record<string, unknown>> = {
  food: { categories: [{ labelKey: "Olive oil", blurbKey: "Pressed in autumn." }] },
  hospitality: {
    rooms: [{ nameKey: "Garden room", descKey: "Opens to the courtyard." }],
    amenities: [{ labelKey: "Rooftop pool" }, { labelKey: "wifi" }],
  },
  fuel: {
    services: [{ labelKey: "Electric charging", blurbKey: "Two fast chargers." }],
    experience: [{ textKey: "Shade over every pump." }],
  },
};

const NEWS = [["query", "/media/gallery/room-1.jpg?v=2"], ["plain", "/media/gallery/room-1.jpg"]].map(([slug, image]) => ({
  id: slug,
  slug,
  title_en: `Story ${slug}`,
  title_ar: `خبر ${slug}`,
  body_en: "Text.",
  body_ar: "نص.",
  featured_image_url: image,
  status: "published",
  published_at: LATE,
  updated_by: null,
  created_at: LATE,
  updated_at: LATE,
}));

let api: Server;
let site: ChildProcess;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  api = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? "/", "http://localhost");
    const scene = SCENES[searchParams.get("entity_id") ?? ""];
    const answer =
      pathname === "/api/v1/content" ? (scene ? [{ content: scene }] : []) : pathname === "/api/v1/news" ? NEWS : null;
    response.writeHead(answer ? 200 : 404, { "content-type": "application/json" });
    response.end(JSON.stringify(answer ?? { detail: "Not found" }));
  });
  await new Promise<void>((ready) => api.listen(API_PORT, "127.0.0.1", ready));
  const backend = `http://127.0.0.1:${API_PORT}`;
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3219"], {
    // Read as local time here, LATE would be a day earlier in Riyadh.
    env: { ...process.env, TZ: "Asia/Tokyo", FASTAPI_URL: backend, FASTAPI_INTERNAL_URL: backend },
    stdio: "ignore",
  });
  await expect
    .poll(() => fetch(`${SITE}/en`).then((r) => r.status, () => 0), { timeout: 30_000 })
    .toBe(200);
});

test.afterAll(() => {
  site?.kill();
  api?.close();
});

for (const locale of ["en", "ar"]) {
  test(`${locale}: published lists show what was typed`, async ({ page }) => {
    const wifi = locale === "en" ? "Wi-Fi" : /\S/;
    await page.goto(`${SITE}/${locale}`);
    for (const [section, texts] of [
      ["#food-supply-chain", ["Olive oil", "Pressed in autumn."]],
      ["#hospitality", ["Garden room", "Opens to the courtyard.", "Rooftop pool"]],
      ["#fuel-stations", ["Electric charging", "Two fast chargers.", "Shade over every pump."]],
    ] as const) {
      for (const text of texts) await expect(page.locator(section)).toContainText(text);
    }
    // An entry can still name a message.
    await expect(page.locator("#hospitality li", { hasText: "Rooftop pool" }).locator("+ li")).toHaveText(wifi);
    for (const [sector, services, texts] of [
      ["food-supply-chain", "#food-services", ["Olive oil", "Pressed in autumn."]],
      ["hospitality", "#hospitality-services", ["Garden room", "Opens to the courtyard.", "Rooftop pool"]],
      ["fuel-stations", "#fuel-services", ["Electric charging", "Two fast chargers."]],
    ] as const) {
      await page.goto(`${SITE}/${locale}/sectors/${sector}`);
      for (const text of texts) await expect(page.locator(services)).toContainText(text);
    }
  });

  test(`${locale}: an article picture with a version in its address shows`, async ({ page }) => {
    for (const address of ["news", "news/query", "news/plain"]) {
      const response = await page.goto(`${SITE}/${locale}/${address}`);
      expect(response!.status()).toBe(200);
      const pictures = page.locator("main article [data-picture] img");
      await expect(pictures.first()).toBeVisible();
      for (const picture of await pictures.all()) {
        await picture.scrollIntoViewIfNeeded();
        await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      }
    }
    // Our own files without one still go through the optimizer.
    await expect(page.locator("main article [data-picture] img").first()).toHaveAttribute("src", /_next\/image/);
  });
}

test("a time without an offset is UTC, and its day is the one in Riyadh", async ({ page }) => {
  await page.goto(`${SITE}/en/news/query`);
  await expect(page.locator("article time").first()).toHaveText("December 21, 2026");
  await expect(page.locator("article time").first()).toHaveAttribute("datetime", `${LATE}Z`);
});
