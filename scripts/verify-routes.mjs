/**
 * Basic route verification against a production build.
 *
 * Usage:  npm run build && npm run verify
 *
 * Asserts:
 *   GET /              -> 3xx redirect to /en        (deterministic canonical)
 *   GET /en            -> 200, lang="en", dir="ltr"
 *   GET /ar            -> 200, lang="ar", dir="rtl", Arabic copy present
 *   GET /<locale>/sectors/<sector> -> 200, own title and address, in the sitemap
 *   GET /<locale>/<about|news|careers|contact|privacy|terms> -> the same
 *   GET /en/nope       -> 404
 *   GET /ar/nope       -> 404
 *   GET /en/%E0%A4%A   -> 404 (broken percent code), also with a file extension,
 *                         under /media, and under /admin with a session cookie
 *
 * Exits non-zero if any assertion fails.
 */
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const PORT = Number(process.env.VERIFY_PORT ?? 3117);
const BASE = `http://127.0.0.1:${PORT}`;
const START_TIMEOUT_MS = 60_000;

const failures = [];
let server;
let serverLog = "";

function assert(condition, message) {
  if (condition) {
    console.log(`  ok   ${message}`);
  } else {
    failures.push(message);
    console.error(`  FAIL ${message}`);
  }
}

async function waitForServer() {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/en`, { redirect: "manual" });
      if (res.status > 0) return;
    } catch {
      // not up yet
    }
    await delay(500);
  }
  throw new Error(
    `Server did not become ready on ${BASE} within ${START_TIMEOUT_MS}ms`,
  );
}

/**
 * Kills the whole `next start` process tree. `server.kill()` alone only
 * terminates the shell wrapper on Windows, which leaves an orphaned server
 * holding the port and keeps this script's event loop alive.
 */
function stopServer() {
  if (!server || server.pid == null) return;
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      server.kill("SIGTERM");
    }
  } catch {
    // best effort
  }
}

async function main() {
  console.log(`\nStarting \`next start\` on ${BASE} …`);

  // Single command string (not an args array) so node does not warn about
  // passing arguments to a shell.
  server = spawn(`npx next start -p ${PORT}`, {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
    shell: true,
    env: {
      ...process.env,
      NEXT_PUBLIC_SITE_URL: BASE,
      PORT: String(PORT),
    },
  });

  server.stdout.on("data", (chunk) => (serverLog += chunk));
  server.stderr.on("data", (chunk) => (serverLog += chunk));

  await waitForServer();
  console.log("Server ready. Running assertions:\n");

  // 1. Root redirects deterministically to /en
  {
    const res = await fetch(`${BASE}/`, { redirect: "manual" });
    const location = res.headers.get("location") ?? "";
    assert(
      res.status >= 300 && res.status < 400,
      `GET / -> 3xx (got ${res.status})`,
    );
    assert(location.endsWith("/en"), `GET / redirects to /en (got "${location}")`);
  }

  // 2. English page
  {
    const res = await fetch(`${BASE}/en`, { redirect: "manual" });
    const html = await res.text();
    assert(res.status === 200, `GET /en -> 200 (got ${res.status})`);
    assert(html.includes('lang="en"'), '/en has lang="en"');
    assert(html.includes('dir="ltr"'), '/en has dir="ltr"');
    assert(html.includes("Food Supply Chain"), "/en renders English nav copy");
    assert(
      html.includes("/ar"),
      "/en exposes the Arabic alternate",
    );
    assert(
      html.includes("We feed, fuel"),
      "/en renders the hero statement",
    );
    assert(
      html.includes("About Alder"),
      "/en renders the corporate introduction",
    );
  }

  // 3. Arabic page — genuinely RTL, not a reversed English page
  {
    const res = await fetch(`${BASE}/ar`, { redirect: "manual" });
    const html = await res.text();
    assert(res.status === 200, `GET /ar -> 200 (got ${res.status})`);
    assert(html.includes('lang="ar"'), '/ar has lang="ar"');
    assert(html.includes('dir="rtl"'), '/ar has dir="rtl"');
    assert(html.includes("سلسلة إمداد الأغذية"), "/ar renders Arabic nav copy");
    assert(
      !html.includes(">Food Supply Chain<"),
      "/ar does not leak English nav labels",
    );
    assert(
      html.includes("غذاء ووقود"),
      "/ar renders the Arabic hero statement",
    );
    assert(
      html.includes("عن ألدر"),
      "/ar renders the Arabic corporate introduction",
    );
    assert(
      !html.includes("We feed, fuel"),
      "/ar does not leak English hero copy",
    );
  }

  // 4. Pages below the homepage
  {
    const names = {
      "sectors/food-supply-chain": { en: "Food Supply Chain", ar: "سلسلة إمداد الأغذية" },
      "sectors/hospitality": { en: "Hospitality", ar: "الضيافة" },
      "sectors/fuel-stations": { en: "Fuel Stations", ar: "محطات الوقود" },
      about: { en: "About", ar: "من نحن" },
      news: { en: "News", ar: "الأخبار" },
      careers: { en: "Careers", ar: "الوظائف" },
      contact: { en: "Contact", ar: "تواصل معنا" },
      privacy: { en: "Privacy", ar: "الخصوصية" },
      terms: { en: "Terms of use", ar: "شروط الاستخدام" },
    };
    const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
    for (const [page, titles] of Object.entries(names)) {
      for (const locale of ["en", "ar"]) {
        const path = `/${locale}/${page}`;
        const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
        const html = await res.text();
        assert(res.status === 200, `GET ${path} -> 200 (got ${res.status})`);
        assert(html.includes(`<title>${titles[locale]} | `), `${path} has its own title`);
        assert(
          new RegExp(`rel="canonical" href="[^"]*${path}"`).test(html),
          `${path} is its own canonical address`,
        );
        assert(sitemap.includes(`${path}</loc>`), `${path} is in the sitemap`);
      }
    }
  }

  // 5. Unknown routes are 404 in both locales
  for (const path of [
    "/en/definitely-not-a-route",
    "/ar/definitely-not-a-route",
    "/en/sectors/definitely-not-a-sector",
    "/ar/sectors/definitely-not-a-sector",
  ]) {
    const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
    assert(res.status === 404, `GET ${path} -> 404 (got ${res.status})`);
  }

  // 6. A broken percent code leads to the 404 page of its language, not to an error
  for (const [path, target] of [
    ["/en/news/%E0%A4%A", "/en/not-found"],
    ["/ar/%E0%A4%A", "/ar/not-found"],
    ["/en/%E0%A4%A.html", "/en/not-found"],
    ["/media/%E0%A4%A.jpg", "/en/not-found"],
    ["/admin/%E0%A4%A", "/en/not-found"],
  ]) {
    const res = await fetch(`${BASE}${path}`, { headers: { cookie: "alder_session=x" } });
    assert(
      res.status === 404 && res.url.endsWith(target),
      `GET ${path} -> 404 at ${target} (got ${res.status} at ${res.url})`,
    );
  }

  // 7. A file whose name holds a valid percent code is still a file
  const encoded = await fetch(`${BASE}/media/gallery/room%2D1.jpg`, { redirect: "manual" });
  assert(encoded.status === 200, `GET /media/gallery/room%2D1.jpg -> 200 (got ${encoded.status})`);

  console.log("");
  if (failures.length > 0) {
    console.error(`${failures.length} assertion(s) failed.`);
    if (serverLog) {
      console.error("\n--- server log ---\n" + serverLog.slice(-4000));
    }
    process.exitCode = 1;
  } else {
    console.log("All route assertions passed.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    if (serverLog) {
      console.error("\n--- server log ---\n" + serverLog.slice(-4000));
    }
    process.exitCode = 1;
  })
  .finally(() => {
    stopServer();
    process.exit(process.exitCode ?? 0);
  });
