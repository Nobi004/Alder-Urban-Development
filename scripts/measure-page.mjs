/**
 * Measures the homepage, or another public page: LCP, layout shift, JavaScript size, longest task.
 *
 * Usage: npm run build, then `node scripts/measure-page.mjs [label]`
 * `MEASURE_PATH=/sectors/hospitality` measures that page instead.
 * Results are printed and saved to evidence/perf-<label>.json (not committed).
 *
 * The phone run slows the CPU 4x and the network to 9 Mbit/s with 170 ms delay.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";

const label = process.argv[2] ?? "latest";
const PAGE = process.env.MEASURE_PATH ?? "";
const PORT = 3218;
const BASE = `http://127.0.0.1:${PORT}`;
const NO_BACKEND = "http://127.0.0.1:59999";
const RUNS = 3;

const devices = {
  phone: { viewport: { width: 390, height: 844 }, cpu: 4, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, cpu: 1 },
};

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function measure(browser, locale, name) {
  const { cpu, ...options } = devices[name];
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  if (name === "phone") {
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 170,
      downloadThroughput: (9 * 1024 * 1024) / 8,
      uploadThroughput: (1.5 * 1024 * 1024) / 8,
    });
  }
  const scripts = new Set();
  let js = 0;
  cdp.on("Network.responseReceived", (e) => {
    if (e.type === "Script") scripts.add(e.requestId);
  });
  cdp.on("Network.loadingFinished", (e) => {
    if (scripts.has(e.requestId)) js += e.encodedDataLength;
  });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, longest: 0 };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__m.lcp = e.startTime)))
      .observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__m.cls += e.value; }))
      .observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => (window.__m.longest = Math.max(window.__m.longest, e.duration))))
      .observe({ type: "longtask", buffered: true });
  });
  await page.goto(`${BASE}/${locale}${PAGE}`, { waitUntil: "load" });
  await page.waitForTimeout(1800);
  const lcp = await page.evaluate(() => window.__m.lcp);
  // Frame pacing while scrolling through the hero.
  const slow = await page.evaluate(async () => {
    let last = performance.now(), slowFrames = 0, frames = 0;
    const from = scrollY, distance = innerHeight * 1.2, start = last;
    await new Promise((done) => {
      const tick = (now) => {
        if (now - last > 34) slowFrames++;
        frames++;
        last = now;
        const p = Math.min(1, (now - start) / 1000);
        scrollTo({ top: from + distance * p, behavior: "instant" });
        if (p < 1) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });
    return Math.round((slowFrames / frames) * 100);
  });
  const rest = await page.evaluate(() => window.__m);
  await context.close();
  return { lcp, cls: rest.cls, longest: rest.longest, jsKB: js / 1024, slowFramesPct: slow };
}

const server = spawn(`npx next start -p ${PORT}`, {
  shell: true,
  stdio: "ignore",
  env: { ...process.env, FASTAPI_URL: NO_BACKEND, FASTAPI_INTERNAL_URL: NO_BACKEND },
});
let browser;
try {
  for (let i = 0; ; i++) {
    try { await fetch(`${BASE}/en`); break; } catch { if (i > 60) throw new Error("server did not start"); await delay(500); }
  }
  browser = await chromium.launch({ channel: "chrome" });
  const results = {};
  for (const name of Object.keys(devices)) {
    for (const locale of ["en", "ar"]) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) runs.push(await measure(browser, locale, name));
      results[`${name} ${locale}`] = Object.fromEntries(
        Object.keys(runs[0]).map((k) => [k, Number(median(runs.map((r) => r[k])).toFixed(k === "cls" ? 3 : 0))]),
      );
    }
  }
  console.table(results);
  mkdirSync("evidence", { recursive: true });
  writeFileSync(`evidence/perf-${label}.json`, JSON.stringify(results, null, 2));
} finally {
  await browser?.close();
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
  else server.kill("SIGTERM");
}
