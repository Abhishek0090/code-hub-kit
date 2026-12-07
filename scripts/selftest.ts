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
import { authConfigError, checkCredentials, createSession, verifySession } from "../src/lib/auth";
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

/** Sign-in rules (src/lib/auth.ts). The environment is set here and restored afterwards. */
async function authChecks() {
  const names = ["AUTH_USERNAME", "AUTH_PASSWORD", "AUTH_SECRET"];
  const saved = Object.fromEntries(names.map((n) => [n, process.env[n]]));
  const set = (env: Record<string, string | undefined>) => {
    for (const n of names) {
      if (env[n] === undefined) delete process.env[n];
      else process.env[n] = env[n];
    }
  };
  const good = { AUTH_USERNAME: "tester", AUTH_PASSWORD: "correct horse", AUTH_SECRET: "s".repeat(32) };

  set(good);
  check(authConfigError() === null, "auth: configured when all three variables are set");
  check(await checkCredentials("tester", "correct horse"), "auth: right username and password accepted");
  check(await checkCredentials("  tester ", "correct horse"), "auth: spaces around the username ignored");
  check(!(await checkCredentials("tester", "Correct horse")), "auth: wrong password refused");
  check(!(await checkCredentials("someone", "correct horse")), "auth: wrong username refused");

  const session = await createSession();
  check(await verifySession(session), "auth: a fresh session verifies");
  const [expires, signature] = session.split(".");
  check(!(await verifySession(`${Number(expires) + 1}.${signature}`)), "auth: a session with a changed expiry is refused");
  check(!(await verifySession(`${Date.now() - 1000}.${signature}`)), "auth: an expired session is refused");
  check(!(await verifySession(undefined)) && !(await verifySession("garbage")), "auth: missing or malformed session refused");
  set({ ...good, AUTH_SECRET: "t".repeat(32) });
  check(!(await verifySession(session)), "auth: a session signed with another secret is refused");
  set({ ...good, AUTH_USERNAME: "someone" });
  check(!(await verifySession(session)), "auth: a session for another username is refused");

  set({ ...good, AUTH_SECRET: undefined });
  check(/AUTH_SECRET/.test(authConfigError() ?? ""), "auth: missing AUTH_SECRET is reported");
  check(!(await checkCredentials("tester", "correct horse")), "auth: nobody signs in while auth is not set up");
  set(good);
  const live = await createSession();
  set({ ...good, AUTH_SECRET: undefined });
  check(!(await verifySession(live)), "auth: no session is accepted while auth is not set up");
  set({ ...good, AUTH_SECRET: "short" });
  check(/too short/.test(authConfigError() ?? ""), "auth: a short AUTH_SECRET is refused");
  set({ ...good, AUTH_PASSWORD: undefined });
  check(/AUTH_PASSWORD/.test(authConfigError() ?? ""), "auth: missing AUTH_PASSWORD is reported");

  set(saved);
}

async function main() {
  await authChecks();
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
