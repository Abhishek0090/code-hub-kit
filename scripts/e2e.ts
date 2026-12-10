/**
 * `npm run e2e`: builds the app into its own folder, starts it against a throwaway in-memory MongoDB, runs the Playwright
 * tests in e2e/, then stops everything. Your .env is not used for secrets or services: every variable the tests care about is
 * set here, and sign-in providers, Sentry and Plausible are switched off.
 *
 *   E2E_SKIP_BUILD=1       reuse the last build in .next-e2e
 *   E2E_PORT=3457          the port to serve on
 *   E2E_BROWSER_CHANNEL    msedge or chrome, to use an installed browser instead of the bundled Chromium
 *   E2E_BASE_URL           test a server you already run; nothing is built or started
 *
 * Anything after `--` goes to Playwright, for example: npm run e2e -- e2e/seo.spec.ts --headed
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MongoMemoryReplSet } from "mongodb-memory-server";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const next = join(root, "node_modules/next/dist/bin/next");
const port = Number(process.env.E2E_PORT || 3457);
const args = process.argv.slice(2).filter((a) => a !== "--");

/**
 * Runs a command and waits for it WITHOUT blocking this process. The in-memory MongoDB writes its log to a pipe that only
 * this process reads, so a blocked event loop (spawnSync) fills the pipe and freezes the database mid-test.
 */
function run(file: string, fileArgs: string[], env: NodeJS.ProcessEnv): Promise<number> {
  return new Promise((done) => {
    const child = spawn(process.execPath, [file, ...fileArgs], { cwd: root, env, stdio: "inherit" });
    child.on("exit", (status) => done(status ?? 1));
    child.on("error", () => done(1));
  });
}

const playwright = (env: NodeJS.ProcessEnv) => run(join(root, "node_modules/@playwright/test/cli.js"), ["test", ...args], env);

async function waitFor(url: string, ms: number) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`The server did not answer at ${url} within ${ms / 1000} s.`);
}

async function main() {
  if (process.env.E2E_BASE_URL) process.exit(await playwright(process.env));

  const base = `http://localhost:${port}`;
  console.log("Starting a throwaway MongoDB (the first run downloads it)...");
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });

  // Empty strings count as set, so they also win over anything in your .env file.
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NEXT_DIST_DIR: ".next-e2e",
    NODE_ENV: "production",
    MONGODB_URI: mongo.getUri(),
    MONGODB_DB: "e2e",
    MONGODB_DNS_SERVERS: "",
    AUTH_SECRET: "e2e-secret-".padEnd(48, "x"),
    BETTER_AUTH_URL: base,
    AUTH_EMAIL_SIGNUP: "on",
    GITHUB_CLIENT_ID: "",
    GITHUB_CLIENT_SECRET: "",
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    // Nothing may be sent to third parties from a test run.
    NEXT_PUBLIC_SENTRY_DSN: "",
    NEXT_PUBLIC_PLAUSIBLE_DOMAIN: "",
    NEXT_PUBLIC_PLAUSIBLE_ENDPOINT: "",
    SENTRY_AUTH_TOKEN: "",
    SENTRY_ORG: "",
    SENTRY_PROJECT: "",
    // A dead address, so server-side runs fail fast and the run limit can be tested without a Piston server.
    PISTON_URL: "http://127.0.0.1:9",
    SITE_OPERATOR: "Example Operator",
    CONTACT_EMAIL: "hello@example.com",
    // Small limits so the tests can reach them.
    RUN_HOURLY_LIMIT: "2",
    UPLOADS_HOURLY_LIMIT: "4",
    USER_QUOTA_MB: "1",
    E2E_BASE_URL: base,
    E2E_AUTH: "1",
  };

  let server: ChildProcess | undefined;
  let code = 1;
  try {
    if (process.env.E2E_SKIP_BUILD && existsSync(join(root, ".next-e2e"))) {
      console.log("Reusing the build in .next-e2e.");
    } else {
      console.log("Building...");
      if ((await run(next, ["build"], env)) !== 0) throw new Error("The build failed.");
    }
    server = spawn(process.execPath, [next, "start", "-p", String(port)], { cwd: root, env, stdio: ["ignore", "inherit", "inherit"] });
    await waitFor(`${base}/api/status`, 60_000);
    code = await playwright(env);
  } finally {
    server?.kill();
    await mongo.stop();
  }
  process.exit(code);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
