import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import { expect, test } from "@playwright/test";

/**
 * What staff publish replaces the sample content. A small stand-in answers in
 * place of the backend, for a second copy of the site.
 */
const SITE = "http://127.0.0.1:3218";
const API_PORT = 3220;

const now = "2026-12-20T09:00:00";
const article = (id: string, title: string, status: string, body: string) => ({
  id,
  slug: id,
  title_en: title,
  title_ar: `${title} ع`,
  body_en: body,
  body_ar: body,
  featured_image_url: null,
  status,
  published_at: now,
  updated_by: null,
  created_at: now,
  updated_at: now,
});

const ANSWERS: Record<string, unknown> = {
  "/api/v1/news": [
    article(
      "real-news",
      "Real news",
      "published",
      "First paragraph.\n\n## A heading\n\n- One\n- Two\n\n<b>not bold</b>",
    ),
    article("secret-draft", "Secret draft", "draft", "Not yet."),
  ],
  "/api/v1/careers": [
    {
      id: "real-role",
      title: "Real role",
      department: "Stores",
      location: "Jeddah",
      description_en: "What the work is.",
      description_ar: "طبيعة العمل.",
      requirements_en: "First need\nSecond need",
      requirements_ar: "الأول\nالثاني",
      status: "published",
      created_at: now,
      updated_at: now,
    },
  ],
  "/api/v1/legal/privacy": {
    id: "privacy",
    page_type: "privacy",
    title_en: "Privacy notice",
    title_ar: "إشعار الخصوصية",
    body_en: "Approved text.",
    body_ar: "نص معتمد.",
    updated_by: null,
    updated_at: now,
  },
};

let api: Server;
let site: ChildProcess;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  api = createServer((request, response) => {
    const answer = ANSWERS[(request.url ?? "").split("?")[0]];
    response.writeHead(answer ? 200 : 404, { "content-type": "application/json" });
    response.end(JSON.stringify(answer ?? { detail: "Not found" }));
  });
  await new Promise<void>((ready) => api.listen(API_PORT, "127.0.0.1", ready));
  const backend = `http://127.0.0.1:${API_PORT}`;
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3218"], {
    env: { ...process.env, FASTAPI_URL: backend, FASTAPI_INTERNAL_URL: backend },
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

test("a published article replaces the sample news", async ({ page }) => {
  for (const [address, list] of [["/en", "#news"], ["/en/news", "#newsroom-list"]]) {
    await page.goto(SITE + address);
    await expect(page.locator(`${list} article`)).toHaveCount(1);
    await expect(page.locator("body")).not.toContainText("Secret draft");
  }
  await page.locator("#newsroom-list").getByRole("link", { name: "Real news" }).click();
  await expect(page.locator("h1:visible")).toHaveText(/Real news/);
  const text = page.locator("article:visible");
  await expect(text.locator("h2")).toHaveText("A heading");
  await expect(text.locator("ul li")).toHaveText(["One", "Two"]);
  // Text from the admin stays text.
  await expect(text).toContainText("<b>not bold</b>");
  await expect(page.locator("#article-more")).toHaveCount(0);
});

test("drafts and sample articles have no page", async ({ page }) => {
  for (const address of ["/en/news/secret-draft", "/en/news/a-second-cold-store"]) {
    await page.goto(SITE + address);
    await expect(page.locator("main")).toContainText("404");
    await expect(page.locator("body")).not.toContainText("Not yet.");
  }
});

test("a published role replaces the sample roles", async ({ page }) => {
  await page.goto(`${SITE}/ar/careers`);
  await expect(page.locator("#jobs-roles li")).toHaveCount(1);
  await page.locator("#jobs-roles a").click();
  await expect(page.locator("h1:visible")).toHaveText(/Real role/);
  await expect(page.locator("#job-details")).toContainText("طبيعة العمل.");
  await expect(page.locator("#job-details li")).toHaveText(["الأول", "الثاني"]);
});

test("a published legal text replaces its draft, the other stays marked", async ({ page }) => {
  await page.goto(`${SITE}/en/privacy`);
  await expect(page.locator("h1")).toHaveText(/Privacy notice/);
  await expect(page.locator("main")).toContainText("Approved text.");
  await expect(page.locator("main")).toContainText("Last updated");
  await expect(page.locator("main")).not.toContainText("sample text");
  await page.goto(`${SITE}/en/terms`);
  await expect(page.locator("main")).toContainText("sample text");
});

test("the sitemap lists published entries only", async ({ request }) => {
  const sitemap = await (await request.get(`${SITE}/sitemap.xml`)).text();
  expect(sitemap).toContain("/en/news/real-news<");
  expect(sitemap).toContain("/ar/careers/real-role<");
  expect(sitemap).not.toMatch(/secret-draft|a-second-cold-store|demo-/);
});
