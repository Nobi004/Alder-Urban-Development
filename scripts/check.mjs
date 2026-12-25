/**
 * One command for the whole quality gate: `npm run check`.
 *
 * Lint, type check, backend tests, production build, route checks. Stops at the
 * first failure and exits non-zero.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

// Point the frontend at a port with no backend, so the route checks see the
// built-in fallback copy whatever is running or configured locally.
const NO_BACKEND = "http://127.0.0.1:59999";
const offline = { FASTAPI_URL: NO_BACKEND, FASTAPI_INTERNAL_URL: NO_BACKEND };

/** The backend virtualenv if there is one, otherwise the system Python. */
function python() {
  const win = process.platform === "win32";
  const venv = path.resolve(
    "backend",
    ".venv",
    win ? "Scripts/python.exe" : "bin/python",
  );
  if (existsSync(venv)) return `"${venv}"`;
  return win ? "python" : "python3";
}

const steps = [
  { name: "lint", command: "npm run lint" },
  { name: "typecheck", command: "npm run typecheck" },
  { name: "backend tests", command: `${python()} -m pytest`, cwd: "backend" },
  { name: "build", command: "npm run build", env: offline },
  { name: "route checks", command: "npm run verify", env: offline },
];

for (const { name, command, cwd, env } of steps) {
  console.log(`\n=== check: ${name} ===`);
  const { status } = spawnSync(command, {
    cwd,
    env: { ...process.env, ...env },
    shell: true,
    stdio: "inherit",
  });
  if (status !== 0) {
    console.error(`\ncheck FAILED at: ${name}`);
    process.exit(status ?? 1);
  }
}

console.log("\ncheck passed: " + steps.map((step) => step.name).join(", "));
