import { expect, test, type Page } from "@playwright/test";
import type { AxeResults } from "axe-core";

/** Accessibility and first-load checks that hold for every page. */

const PAGES = [
  "",
  "/sectors/food-supply-chain",
  "/sectors/hospitality",
  "/sectors/fuel-stations",
  "/about",
  "/news",
  "/news/a-second-cold-store",
  "/careers",
  "/careers/demo-fleet-planner",
  "/contact",
  "/privacy",
  "/nothing-here",
];
/** Pages that open on a picture. */
const PICTURES = PAGES.slice(0, 6).concat("/careers", "/contact");

async function openStill(page: Page, address: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(address);
  await page.waitForTimeout(400);
}

for (const locale of ["en", "ar"]) {
  test(`${locale}: no page breaks an accessibility rule`, async ({ page }) => {
    test.slow();
    for (const address of PAGES) {
      await page.setViewportSize({ width: 375, height: 812 });
      await openStill(page, `/${locale}${address}`);
      await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      for (const width of [375, 1280]) {
        await page.setViewportSize({ width, height: 812 });
        const broken = await page.evaluate(async () => {
          const { axe } = window as unknown as { axe: { run: (...a: unknown[]) => Promise<AxeResults> } };
          const result = await axe.run(document, {
            // It cannot see the dark band under the see-through header. Contrast has
            // its own tests, below and in `content.spec.ts`.
            rules: { "color-contrast": { enabled: false } },
          });
          return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
        });
        expect(broken, `${address} at ${width}`).toEqual([]);
      }
    }
  });

  test(`${locale}: nothing is cut off or too small to tap`, async ({ page }) => {
    test.slow();
    for (const address of PAGES) {
      await openStill(page, `/${locale}${address}`);
      for (const [width, height] of [[320, 640], [768, 1024], [844, 390], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(150);
        const bad = await page.evaluate(() => {
          const found: string[] = [];
          if (document.documentElement.scrollWidth > innerWidth) found.push("page too wide");
          for (const el of document.querySelectorAll<HTMLElement>("header *, main *, footer *")) {
            if (!el.checkVisibility() || el.closest(".sr-only, [aria-hidden=true], svg")) continue;
            const box = el.getBoundingClientRect();
            const name = el.textContent!.trim().slice(0, 40) || el.getAttribute("aria-label");
            const text = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim());
            if (text && (box.left < -1 || box.right > innerWidth + 1)) found.push(`cut off: ${name}`);
            if (el.matches("a[href], button, summary") && Math.min(box.width, box.height) < 24) {
              found.push(`too small: ${name}`);
            }
          }
          return found;
        });
        expect(bad, `${address} at ${width}`).toEqual([]);
      }
    }
  });

  test(`${locale}: text over the opening pictures is readable`, async ({ page }) => {
    test.slow();
    for (const address of PICTURES) {
      for (const [width, height] of [[375, 812], [768, 1024], [1280, 800]]) {
        await page.setViewportSize({ width, height });
        await openStill(page, `/${locale}${address}`);
        // Where the texts are and their colours, then the same screen without them.
        const texts = await page.evaluate(() =>
          Array.from(document.querySelectorAll("header *, main section:first-of-type *"))
            .filter(
              (el) =>
                el.checkVisibility() &&
                !el.closest(".sr-only, [aria-hidden=true]") &&
                Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim()),
            )
            .map((el) => {
              const range = document.createRange();
              range.selectNodeContents(el);
              const { x, y, width: w, height: h } = range.getBoundingClientRect();
              const { color, fontSize } = getComputedStyle(el);
              return { name: el.textContent!.trim(), x, y, w, h, color, size: parseFloat(fontSize) };
            })
            .filter(({ y, w, h }) => w > 2 && y >= 0 && y + h < innerHeight),
        );
        expect(texts.length).toBeGreaterThan(2);
        await page.addStyleTag({ content: "* { color: transparent !important }" });
        await page.waitForTimeout(350);
        const picture = (await page.screenshot()).toString("base64");
        const weak = await page.evaluate(
          async ([source, items]) => {
            const image = new Image();
            image.src = `data:image/png;base64,${source}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            [canvas.width, canvas.height] = [image.width, image.height];
            const screen = canvas.getContext("2d", { willReadFrequently: true })!;
            const dot = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
            const light = (rgb: number[]) => {
              const [r, g, b] = rgb.map((v) =>
                v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
              );
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            screen.drawImage(image, 0, 0);
            return items.flatMap((item) => {
              dot.clearRect(0, 0, 1, 1);
              dot.fillStyle = item.color;
              dot.fillRect(0, 0, 1, 1);
              const [r, g, b, a] = dot.getImageData(0, 0, 1, 1).data;
              const { data } = screen.getImageData(Math.max(0, item.x), item.y, item.w, item.h);
              const ratios: number[] = [];
              for (let i = 0; i < data.length; i += 28) {
                const under = [data[i], data[i + 1], data[i + 2]];
                const over = [r, g, b].map((v, c) => v * (a / 255) + under[c] * (1 - a / 255));
                const [x, y] = [light(over), light(under)];
                ratios.push((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05));
              }
              // Nearly the brightest spot behind it: a few pixels may be worse.
              const ratio = ratios.sort((x, y) => x - y)[Math.floor(ratios.length * 0.02)];
              return ratio < (item.size >= 24 ? 3 : 4.5) ? [`${item.name} ${ratio.toFixed(2)}`] : [];
            });
          },
          [picture, texts] as const,
        );
        expect(weak, `${address} at ${width}`).toEqual([]);
      }
    }
  });

  test(`${locale}: the keyboard reaches everything on a page, and shows where it is`, async ({
    page,
  }) => {
    for (const address of ["/contact", "/careers"]) {
      await openStill(page, `/${locale}${address}`);
      const total = await page.evaluate(
        () =>
          Array.from(document.querySelectorAll<HTMLElement>("a[href], button, summary")).filter(
            (el) => el.checkVisibility({ visibilityProperty: true }) && el.tabIndex >= 0,
          ).length,
      );
      const reached = new Set<string>();
      for (let i = 0; i < total; i++) {
        await page.keyboard.press("Tab");
        const at = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const { outlineStyle, outlineWidth } = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          return {
            key: `${el.tagName} ${el.textContent} ${el.getAttribute("aria-label")} ${Math.round(box.x)} ${Math.round(box.y + scrollY)}`,
            ring: outlineStyle !== "none" && parseFloat(outlineWidth) >= 2,
            shown: box.bottom > 0 && box.top < innerHeight,
          };
        });
        expect(at, at.key).toMatchObject({ ring: true, shown: true });
        reached.add(at.key);
      }
      expect(reached.size).toBeGreaterThanOrEqual(total - 1);
    }
  });
}

test("a first visit loads only what it shows", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => files.push(request.url()));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en");
  await page.waitForTimeout(2500);
  // The opening clip, and no other before the visitor scrolls.
  expect(files.filter((url) => url.endsWith(".mp4")).map((url) => url.split("/").pop())).toEqual([
    "hero-phone.mp4",
  ]);
  // Two for the texts, one for the word "العربية" in the menu or footer.
  expect(files.filter((url) => url.endsWith(".woff2")).length).toBeLessThanOrEqual(3);
});
