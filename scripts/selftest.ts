/**
 * End-to-end check: packs a fixture project (or a real folder), runs every generated script
 * and compares the result byte for byte with the source.
 *
 *   npm run selftest                 built-in fixture with the awkward cases
 *   npm run selftest -- <folder>     a real project
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { classify } from "../src/lib/pack/filters";
import { generateScripts, loadFiles } from "../src/lib/pack/generate";
import type { ScriptFormat } from "../src/lib/pack/types";
import { unpackScripts } from "../src/lib/pack/unpack";
import { authConfigError } from "../src/lib/auth";
import vm from "node:vm";
import manifest from "../src/app/manifest";
import { emailConfigured, escapeHtml, passwordResetEnabled, resetEmail } from "../src/lib/mail";
import { fromFilesInput } from "../src/lib/sources";
import { LIMITS, waitText } from "../src/lib/limits";
import { contactEmail, legalGaps, operatorName, publicPaths, siteUrl, TOOLS } from "../src/lib/site";
import { ALWAYS_PRIVATE, isUnder, signInMandatory, TOOL_PREFIXES } from "../src/lib/access";
import { readProject } from "./read-project";

const root = mkdtempSync(join(tmpdir(), "c2s-test-"));
let failures = 0;

function check(ok: boolean, label: string) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failures++;
}

function makeFixture(dir: string) {
  const write = (p: string, data: string | Uint8Array) => {
    mkdirSync(join(dir, p, ".."), { recursive: true });
    writeFileSync(join(dir, p), data);
  };
  write("package.json", JSON.stringify({ name: "fixture", scripts: { dev: "next dev" } }, null, 2));
  write("package-lock.json", "{}\n");
  write("src/app/page.tsx", "export default function Page() {\n  return <p>hi `${x}` $HOME</p>;\n}\n");
  write("windows-crlf.txt", "line one\r\nline two\r\n");
  write("public/random.bin", randomBytes(150_000));
  write("public/logo.png", randomBytes(3000));
  write("gradlew", "#!/bin/sh\necho gradle\n");
  write("caf\u00e9/na\u00efve \u65e5\u672c.txt", "unicode path\n");
  write("it's quoted & spaced/file name.txt", "quotes\n");
  write("a".repeat(60) + "/" + "b".repeat(60) + "/long-path-file.ts", "export {};\n");
  write("empty.txt", "");
  write(".gitignore", "*.log\n/out\n");
  write("debug.log", "ignored by .gitignore\n");
  write("out/ignored.js", "ignored\n");
  write(".env", "SECRET=1\n");
  write(".env.example", "SECRET=\n");
  write("node_modules/pkg/index.js", "skipped\n");
  mkdirSync(join(dir, "empty-dir"), { recursive: true });
}

/**
 * On Windows, Git for Windows' bash found next to git.exe (PowerShell terminals rarely have bash on PATH, and a
 * WSL bash would run in Linux with Windows paths). Elsewhere, bash on PATH.
 */
function findBash(): string | null {
  if (process.platform === "win32") {
    const gits = (spawnSync("where.exe", ["git"], { encoding: "utf8" }).stdout ?? "").split(/\r?\n/).filter(Boolean);
    for (const git of gits) {
      for (const up of ["..", "../..", "../../.."]) {
        for (const rel of ["bin/bash.exe", "usr/bin/bash.exe"]) {
          const p = resolve(dirname(git), up, rel);
          if (existsSync(p)) return p;
        }
      }
    }
  }
  return spawnSync("bash", ["-c", "exit 0"]).status === 0 ? "bash" : null;
}

const BASH = findBash();

function run(format: ScriptFormat, script: string, cwd: string, extra: string[] = []) {
  const [cmd, args] =
    format === "node"
      ? ["node", [script, ...extra]]
      : format === "bash"
        ? [BASH ?? "bash", [script, ...extra]]
        : ["powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, ...extra]];
  return spawnSync(cmd, args as string[], { cwd, encoding: "utf8" });
}

function sameTree(expected: Map<string, Buffer>, dir: string): string[] {
  const problems: string[] = [];
  for (const [p, data] of expected) {
    let got: Buffer;
    try {
      got = readFileSync(join(dir, p));
    } catch {
      problems.push(`missing ${p}`);
      continue;
    }
    if (!got.equals(data)) problems.push(`differs ${p}`);
  }
  return problems;
}

/** Account setup rules (src/lib/auth.ts) and limit settings (src/lib/limits.ts). The environment is restored afterwards. */
async function accountChecks() {
  const names = [
    "MONGODB_URI", "AUTH_SECRET", "BETTER_AUTH_URL", "NODE_ENV", "RUN_HOURLY_LIMIT", "USER_QUOTA_MB", "RESEND_API_KEY", "EMAIL_FROM",
  ];
  const saved = Object.fromEntries(names.map((n) => [n, process.env[n]]));
  const env = process.env as Record<string, string | undefined>;
  const set = (values: Record<string, string | undefined>) => {
    for (const n of names) {
      if (values[n] === undefined) delete env[n];
      else env[n] = values[n];
    }
  };
  const secret = "s".repeat(32);
  const dev = { MONGODB_URI: "mongodb://localhost", AUTH_SECRET: secret, NODE_ENV: "development" };
  const live = { ...dev, NODE_ENV: "production", BETTER_AUTH_URL: "https://hub.example.com" };

  set(dev);
  check(authConfigError() === null, "accounts: development works with just MONGODB_URI and AUTH_SECRET");
  set({ ...dev, MONGODB_URI: undefined });
  check(/MONGODB_URI/.test(authConfigError() ?? ""), "accounts: missing MONGODB_URI is reported");
  set({ ...dev, AUTH_SECRET: undefined });
  check(/AUTH_SECRET/.test(authConfigError() ?? ""), "accounts: missing AUTH_SECRET is reported");
  set({ ...dev, AUTH_SECRET: "short" });
  check(/too short/.test(authConfigError() ?? ""), "accounts: a short AUTH_SECRET is refused");

  set(live);
  check(authConfigError() === null, "accounts: production works with a secret and BETTER_AUTH_URL");
  set({ ...live, BETTER_AUTH_URL: undefined });
  check(/BETTER_AUTH_URL/.test(authConfigError() ?? ""), "accounts: production without BETTER_AUTH_URL is refused");

  check(!emailConfigured() && !passwordResetEnabled(), "mail: production without RESEND_API_KEY and EMAIL_FROM has no password reset");
  set({ ...live, RESEND_API_KEY: "re_x" });
  check(!emailConfigured() && !passwordResetEnabled(), "mail: a key without EMAIL_FROM is not enough");
  set({ ...live, RESEND_API_KEY: "re_x", EMAIL_FROM: "Code Hub <no-reply@example.com>" });
  check(emailConfigured() && passwordResetEnabled(), "mail: both settings turn password reset on");
  set(dev);
  check(!emailConfigured() && passwordResetEnabled(), "mail: development has password reset, with the link logged to the console");
  const mail = resetEmail('https://hub.example.com/api/auth/reset-password/tok?callbackURL=%2Freset-password&x="><b>');
  check(mail.text.includes("https://hub.example.com/api/auth/reset-password/tok") && mail.subject.includes("Reset"), "mail: the reset email carries the link");
  check(!mail.html.includes('"><b>') && escapeHtml("<&>\"'") === "&lt;&amp;&gt;&quot;&#39;", "mail: the link is HTML-escaped in the email body");

  set({});
  check(LIMITS.runPerHour() === 60 && LIMITS.userQuotaBytes() === 100 * 1024 * 1024, "limits: defaults are 60 server runs an hour and 100 MB");
  set({ RUN_HOURLY_LIMIT: "5", USER_QUOTA_MB: "250" });
  check(LIMITS.runPerHour() === 5 && LIMITS.userQuotaBytes() === 250 * 1024 * 1024, "limits: environment variables override them");
  set({ RUN_HOURLY_LIMIT: "abc", USER_QUOTA_MB: "-3" });
  check(LIMITS.runPerHour() === 60 && LIMITS.userQuotaBytes() === 100 * 1024 * 1024, "limits: a bad value falls back to the default");
  check(waitText(30) === "30 seconds" && waitText(600) === "10 minutes" && waitText(3900) === "65 minutes" && waitText(7500) === "2 hours 5 minutes", "limits: wait times read naturally");

  set(saved);
}

/** Public site facts (src/lib/site.ts): the URL fallback, the legal-page warning and what the sitemap lists. */
/** The web app manifest, and public/sw.js run against a fake service worker scope: what it caches and what it never touches. */
async function pwaChecks() {
  const m = manifest();
  const icons = m.icons ?? [];
  check(m.display === "standalone" && m.start_url!.startsWith(m.scope ?? "/") && Boolean(m.name), "pwa: manifest is standalone and its start page is inside its scope");
  check(icons.some((i) => i.sizes === "192x192") && icons.some((i) => i.sizes === "512x512") && icons.some((i) => i.purpose === "maskable"), "pwa: manifest has 192, 512 and maskable icons");
  check((m.shortcuts ?? []).every((s) => s.url.startsWith("/")), "pwa: shortcuts are same-site paths");

  const store = new Map<string, Map<string, string>>();
  const handlers: Record<string, (e: unknown) => void> = {};
  let networkUp = true;
  const fetched: string[] = [];
  const cacheFor = (name: string) => {
    if (!store.has(name)) store.set(name, new Map());
    const c = store.get(name)!;
    return {
      addAll: async (urls: string[]) => urls.forEach((u) => c.set(u, `cached:${u}`)),
      match: async (r: string | { url: string }) => c.get(typeof r === "string" ? r : new URL(r.url).pathname),
      put: async (r: { url: string }, res: { body: string }) => void c.set(new URL(r.url).pathname, `cached:${res.body}`),
      keys: async () => [...c.keys()].map((k) => ({ url: `https://hub.test${k}` })),
      delete: async (k: { url: string }) => c.delete(new URL(k.url).pathname),
    };
  };
  const scope = {
    self: { location: { origin: "https://hub.test" }, addEventListener: (t: string, h: (e: unknown) => void) => (handlers[t] = h), skipWaiting: async () => {}, clients: { claim: async () => {} } },
    caches: {
      open: async (n: string) => cacheFor(n),
      keys: async () => [...store.keys()],
      delete: async (n: string) => store.delete(n),
      match: async (u: string) => [...store.values()].map((c) => c.get(u)).find(Boolean),
    },
    fetch: async (r: { url: string }) => {
      fetched.push(new URL(r.url).pathname);
      if (!networkUp) throw new TypeError("offline");
      return { ok: true, body: "fresh:" + new URL(r.url).pathname, clone() { return this; } };
    },
    URL,
  };
  vm.runInNewContext(readFileSync(join(process.cwd(), "public", "sw.js"), "utf8"), scope);

  const req = (path: string, init: { method?: string; mode?: string } = {}) => ({ url: "https://hub.test" + path, method: init.method ?? "GET", mode: init.mode ?? "no-cors" });
  const ask = async (r: ReturnType<typeof req>) => {
    let answer: Promise<unknown> | null = null;
    handlers.fetch({ request: r, respondWith: (p: Promise<unknown>) => (answer = p) });
    return answer ? await answer : "untouched";
  };
  let waiting: Promise<unknown> = Promise.resolve();
  handlers.install({ waitUntil: (p: Promise<unknown>) => (waiting = p) });
  await waiting;
  check(store.get("code-hub-v1-static")?.has("/offline") === true, "pwa: the offline page is stored when the worker installs");

  check((await ask(req("/api/scripts"))) === "untouched" && (await ask(req("/api/auth/get-session"))) === "untouched", "pwa: /api/ is never touched, so nothing private is cached");
  check((await ask(req("/upload", { method: "POST" }))) === "untouched", "pwa: only GET requests are handled");
  check((await ask(req("/project", { mode: "navigate" }))) !== "cached:/offline" && !store.get("code-hub-v1-static")!.has("/project"), "pwa: pages are fetched from the network and not stored");
  networkUp = false;
  check((await ask(req("/project", { mode: "navigate" }))) === "cached:/offline", "pwa: offline, a page load shows the offline page");
  networkUp = true;
  check((await ask(req("/_next/static/a.js"))) !== "untouched" && fetched.filter((p) => p === "/_next/static/a.js").length === 1, "pwa: a build file is fetched once");
  networkUp = false;
  check((await ask(req("/_next/static/a.js"))) === "cached:fresh:/_next/static/a.js", "pwa: and then served from the cache, even offline");
  check((await ask(req("/some/image.png"))) === "untouched", "pwa: other files are left to the browser");
  store.set("code-hub-v0-static", new Map());
  let done: Promise<unknown> = Promise.resolve();
  handlers.activate({ waitUntil: (p: Promise<unknown>) => (done = p) });
  await done;
  check(!store.has("code-hub-v0-static") && store.has("code-hub-v1-static"), "pwa: activating removes caches from older versions");
}

/** "Choose files": loose files get flat paths, same names are kept apart, one file names the project after itself. */
async function fileInputChecks() {
  const f = (name: string, body: string) => new File([body], name);
  const many = fromFilesInput([f("a.txt", "1"), f("A.txt", "2"), f("a.txt", "3"), f("notes", "4")] as unknown as FileList);
  const paths = many.files.map((x) => x.path);
  check(paths.join("|") === "a.txt|A (2).txt|a (3).txt|notes", `files input: same names stay apart (${paths.join(", ")})`);
  check(many.name === "files" && many.skipped.length === 0 && many.emptyDirs.length === 0, "files input: several files make a project called files");
  const one = fromFilesInput([f("report.final.csv", "x")] as unknown as FileList);
  check(one.name === "report.final", "files input: a single file names the project after itself");
  check(new TextDecoder().decode(await many.files[1].read()) === "2", "files input: contents are read back");
}

function siteChecks() {
  const names = ["BETTER_AUTH_URL", "SITE_OPERATOR", "CONTACT_EMAIL", "SIGN_IN_MANDATORY"];
  const saved = Object.fromEntries(names.map((n) => [n, process.env[n]]));
  const env = process.env as Record<string, string | undefined>;
  const set = (values: Record<string, string | undefined>) => {
    for (const n of names) {
      if (values[n] === undefined) delete env[n];
      else env[n] = values[n];
    }
  };

  set({});
  check(siteUrl().href === "http://localhost:3000/", "site: with no BETTER_AUTH_URL the base is localhost");
  check(legalGaps().join() === "SITE_OPERATOR,CONTACT_EMAIL", "site: both missing legal details are named");
  set({ BETTER_AUTH_URL: "not a url" });
  check(siteUrl().href === "http://localhost:3000/", "site: a bad BETTER_AUTH_URL falls back instead of crashing the build");
  set({ BETTER_AUTH_URL: "https://hub.example.com", SITE_OPERATOR: "  Example Ltd ", CONTACT_EMAIL: "" });
  check(siteUrl().origin === "https://hub.example.com" && operatorName() === "Example Ltd", "site: the URL is used and the operator is trimmed");
  check(contactEmail() === null && legalGaps().join() === "CONTACT_EMAIL", "site: an empty CONTACT_EMAIL counts as missing");
  set({ SITE_OPERATOR: "Example Ltd", CONTACT_EMAIL: "hi@example.com" });
  check(legalGaps().length === 0, "site: nothing is reported once both are set");

  env.SIGN_IN_MANDATORY = "no";
  check(!publicPaths().some((p) => ["/login", "/upload", "/scripts"].includes(p)), "site: the sitemap leaves out account pages");
  check(["/", "/project", "/privacy", "/terms"].every((p) => publicPaths().includes(p)), "site: with sign-in optional the sitemap lists the landing, Project to Script and legal pages");
  env.SIGN_IN_MANDATORY = "yes";
  check(publicPaths().join() === "/,/privacy,/terms", "site: with sign-in mandatory the sitemap lists only the landing and legal pages");
  delete env.SIGN_IN_MANDATORY;
  check(new Set(TOOLS.map((t) => t.href)).size === TOOLS.length, "site: every tool has its own address");
  set(saved);
}

/** SIGN_IN_MANDATORY (src/lib/access.ts): the default is closed, and only an explicit no opens the browser tools. */
function accessChecks() {
  const env = process.env as Record<string, string | undefined>;
  const saved = env.SIGN_IN_MANDATORY;
  delete env.SIGN_IN_MANDATORY;
  check(signInMandatory(), "access: sign-in is mandatory by default");
  for (const v of ["yes", "YES", "true", "on", "1", "", "  yes  "]) {
    env.SIGN_IN_MANDATORY = v;
    check(signInMandatory(), `access: SIGN_IN_MANDATORY="${v}" keeps sign-in mandatory`);
  }
  for (const v of ["no", "NO", " No ", "false", "off", "0"]) {
    env.SIGN_IN_MANDATORY = v;
    check(!signInMandatory(), `access: SIGN_IN_MANDATORY="${v}" makes the browser tools public`);
  }
  env.SIGN_IN_MANDATORY = "nope";
  check(signInMandatory(), "access: an unrecognised value keeps the site closed");
  check(ALWAYS_PRIVATE.every((p) => !TOOL_PREFIXES.includes(p)), "access: the upload pages are private whatever the setting");
  check(isUnder("/convert/format", "/convert") && isUnder("/run", "/run") && !isUnder("/running", "/run") && !isUnder("/", "/run"), "access: path matching is exact on segment boundaries");
  if (saved === undefined) delete env.SIGN_IN_MANDATORY;
  else env.SIGN_IN_MANDATORY = saved;
}

async function main() {
  await accountChecks();
  accessChecks();
  siteChecks();
  await fileInputChecks();
  await pwaChecks();
  const source = process.argv[2] ? resolve(process.argv[2]) : join(root, "source");
  if (!process.argv[2]) makeFixture(source);
  const { files: all, emptyDirs } = readProject(source);
  const classified = await classify(all, true);
  const included = classified.filter((c) => !c.reason).map((c) => c.file);
  const leftOut = classified.filter((c) => c.reason === "secret").map((c) => c.file.path);
  const packed = await loadFiles(included);
  const expected = new Map(packed.map((f) => [f.path, Buffer.from(f.data)]));
  console.log(`Source ${source}: ${all.length} files read, ${packed.length} included, left out: ${leftOut.join(", ") || "none"}\n`);

  if (!process.argv[2]) {
    check(!expected.has("debug.log") && !expected.has("out/ignored.js"), ".gitignore rules applied");
    check(!expected.has(".env") && expected.has(".env.example"), ".env left out, .env.example kept");
    check(![...expected.keys()].some((p) => p.startsWith("node_modules/")), "node_modules skipped");
    check(packed.find((f) => f.path === "gradlew")?.mode === 0o755, "gradlew marked executable");
  }

  const hasPowershell = spawnSync("powershell", ["-NoProfile", "-Command", "exit 0"]).status === 0;
  const formats: ScriptFormat[] = ["node", ...(BASH ? (["bash"] as const) : []), ...(hasPowershell ? (["powershell"] as const) : [])];
  if (!BASH) console.log("SKIP  bash: not found (install Git for Windows, or run from Git Bash)");
  if (!hasPowershell) console.log("SKIP  powershell: not found");

  for (const partBytes of [null, 60_000]) {
    const scripts = await generateScripts({ name: basename(source), files: packed, emptyDirs, formats, partBytes, leftOut });
    for (const format of formats) {
      const mine = scripts.filter((s) => s.format === format);
      const label = `${format}, ${mine.length === 1 ? "single script" : `${mine.length} parts`}`;
      const target = join(root, `out-${format}-${partBytes ?? "single"}`);
      mkdirSync(target);
      let ok = true;
      // Run parts in reverse order to prove order doesn't matter.
      for (const s of [...mine].reverse()) {
        const scriptPath = join(target, s.fileName);
        writeFileSync(scriptPath, s.content);
        const r = run(format, scriptPath, target);
        rmSync(scriptPath);
        if (r.status !== 0) {
          ok = false;
          console.log(r.stdout, r.stderr);
        }
      }
      const problems = sameTree(expected, target);
      if (problems.length) console.log("  " + problems.slice(0, 5).join("\n  "));
      check(ok && !problems.length, `${label}: all ${expected.size} files identical`);
      if (!process.argv[2]) check(statSync(join(target, "empty-dir"), { throwIfNoEntry: false })?.isDirectory() === true, `${label}: empty folder kept`);

      // Uploaded Files unpacks the same payload in the browser, without running the script.
      const unpacked = unpackScripts(mine.map((s) => ({ fileName: s.fileName, content: s.content })));
      const unpackedByPath = new Map(unpacked.files.map((f) => [f.path, Buffer.from(f.data)]));
      const unpackBad = [...expected].filter(([p, data]) => !unpackedByPath.get(p)?.equals(data));
      check(!unpackBad.length && unpackedByPath.size === expected.size, `${label}: browser unpack gives the same ${expected.size} files`);
      if (format === "node" && !partBytes && process.platform !== "win32") {
        check((statSync(join(target, "gradlew")).mode & 0o111) !== 0, "node: gradlew is executable");
      }
    }

    if (partBytes === null && !process.argv[2]) {
      const node = scripts.find((s) => s.format === "node")!;
      const bash = scripts.find((s) => s.format === "bash");

      // A paste that was cut off must be refused before anything is written.
      const cutDir = join(root, "cut");
      mkdirSync(cutDir);
      const cut = node.content.slice(0, Math.floor(node.content.length * 0.7)) + "\n`;\n}\n";
      writeFileSync(join(cutDir, "x.mjs"), cut);
      const r = run("node", join(cutDir, "x.mjs"), cutDir);
      check(r.status !== 0 && /damaged/.test(r.stderr) && readdirSync(cutDir).length === 1, "node: cut-off script refused, nothing written");

      // A non-empty folder is written over, never refused: project files replaced, other files kept.
      for (const format of formats) {
        const s = scripts.find((x) => x.format === format)!;
        const cases: [string, Record<string, string>, string][] = [
          ["same-pkg", { "package.json": '{"name":"fixture"}', "src/app/page.tsx": "old" }, "an older copy"],
          ["other-pkg", { "package.json": '{"name":"something-else"}', "notes-of-mine.txt": "mine" }, "a different project"],
          ["unrelated", { "other.txt": "x", "docs/readme.md": "y" }, "unrelated files"],
        ];
        for (const [tag, files, label] of cases) {
          const dir = join(root, `existing-${format}-${tag}`);
          for (const [p, data] of Object.entries(files)) {
            mkdirSync(join(dir, p, ".."), { recursive: true });
            writeFileSync(join(dir, p), data);
          }
          writeFileSync(join(dir, s.fileName), s.content);
          const r = run(format, join(dir, s.fileName), dir);
          if (r.status) console.log(r.stdout, r.stderr);
          const kept = Object.keys(files).filter((p) => !expected.has(p));
          check(
            r.status === 0 && !sameTree(expected, dir).length && kept.every((p) => readFileSync(join(dir, p), "utf8") === files[p]),
            `${format}: folder with ${label} is written over, other files kept`,
          );
        }
      }

      // Update: a file from an older version is reported, and removed with --prune.
      const upd = join(root, "out-node-single");
      const manifest = JSON.parse(readFileSync(join(upd, ".code-to-script.json"), "utf8"));
      manifest.files.push("old-file.ts");
      writeFileSync(join(upd, ".code-to-script.json"), JSON.stringify(manifest));
      writeFileSync(join(upd, "old-file.ts"), "old");
      writeFileSync(join(upd, "src/app/page.tsx"), "locally edited");
      writeFileSync(join(upd, node.fileName), node.content);
      const dry = run("node", join(upd, node.fileName), upd, ["--dry-run"]);
      check(/would be updated: src\/app\/page.tsx/.test(dry.stdout) && readFileSync(join(upd, "src/app/page.tsx"), "utf8") === "locally edited", "node: --dry-run reports without writing");
      const up = run("node", join(upd, node.fileName), upd, ["--prune"]);
      check(up.status === 0 && /1 updated/.test(up.stdout), "node: update restores an edited file");
      check(!readdirSync(upd).includes("old-file.ts"), "node: --prune removes a dropped file");

      // Update script: applies onto a copy that has no manifest, keeps the user's own files, removes obsolete ones.
      const [updater] = await generateScripts({
        name: basename(source),
        files: packed,
        emptyDirs,
        formats: ["node"],
        partBytes: null,
        leftOut,
        update: { projectNames: ["fixture"], obsolete: ["old-module/removed.ts"] },
      });
      const existing = join(root, "existing-copy");
      mkdirSync(join(existing, "old-module"), { recursive: true });
      writeFileSync(join(existing, "package.json"), JSON.stringify({ name: "fixture" }));
      writeFileSync(join(existing, "old-module/removed.ts"), "old");
      writeFileSync(join(existing, "mine.txt"), "user file");
      writeFileSync(join(existing, updater.fileName), updater.content);
      const applied = run("node", join(existing, updater.fileName), existing, ["--no-install"]);
      if (applied.status) console.log(applied.stdout, applied.stderr);
      check(
        applied.status === 0 &&
          !sameTree(expected, existing).length &&
          !readdirSync(existing).includes("old-module") &&
          readFileSync(join(existing, "mine.txt"), "utf8") === "user file",
        "update script: applies, removes obsolete file and its folder, keeps user files",
      );
      const other = join(root, "other-project");
      mkdirSync(other);
      writeFileSync(join(other, "package.json"), JSON.stringify({ name: "something-else" }));
      writeFileSync(join(other, updater.fileName), updater.content);
      check(run("node", join(other, updater.fileName), other).status !== 0, "update script: refuses a different project");

      // CRLF: a bash script saved by a Windows editor still runs.
      if (bash) {
        const crlfDir = join(root, "crlf");
        mkdirSync(crlfDir);
        writeFileSync(join(crlfDir, "x.sh"), bash.content.replace(/\n/g, "\r\n"));
        const rc = run("bash", join(crlfDir, "x.sh"), crlfDir);
        if (rc.status) console.log(rc.stdout, rc.stderr);
        check(rc.status === 0 && !sameTree(expected, crlfDir).length, "bash: runs with CRLF line endings");
      }

      const sizes = scripts.map((s) => `${s.fileName} ${(s.content.length / 1024).toFixed(0)} KB`).join(", ");
      console.log(`\nSizes: ${sizes}`);
    }
  }

  rmSync(root, { recursive: true, force: true });
  console.log(failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
