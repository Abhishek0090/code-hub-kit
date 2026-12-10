import { mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { zipSync, strToU8 } from "fflate";
import { expect, test } from "@playwright/test";

test.describe("browser tools", () => {
  test("Format Convert turns JSON into YAML as you type", async ({ page }) => {
    await page.goto("/convert/format");
    const input = page.locator(".cm-content").first();
    await input.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.insertText('{"name": "hub", "tags": ["a", "b"]}');
    const output = page.locator(".cm-content").nth(1);
    await expect(output).toContainText("name: hub");
    await expect(output).toContainText("- a");

    await input.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.insertText("{ broken");
    await expect(page.getByText(/Can't convert/)).toBeVisible();
  });

  test("Run Code runs JavaScript in the browser", async ({ page }) => {
    await page.goto("/run");
    await page.getByLabel("Language").selectOption("javascript");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.locator("pre")).toContainText("Hello, world!");
    await expect(page.getByText(/exit 0/)).toBeVisible();
  });

  test("Run Code says a server language needs the run server, and a signed-out run points to sign-in", async ({ page }) => {
    await page.goto("/run");
    await page.getByLabel("Language").selectOption("go");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.locator("pre")).toContainText(/sign in|Piston|PISTON_URL/i);
  });

  test("Project to Script packs a .zip into a script that rebuilds the same files", async ({ page }, info) => {
    const files: Record<string, string> = {
      "demo/README.md": "# Demo\nline two\n",
      "demo/src/index.js": "console.log('hi');\n",
      "demo/data/ünï-cødé.json": '{"ok": true}\n',
    };
    const zip = zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));

    await page.goto("/project");
    await page.locator('input[accept*="zip"]').setInputFiles({ name: "demo.zip", mimeType: "application/zip", buffer: Buffer.from(zip) });
    await page.getByRole("button", { name: /Generate script/ }).click();

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).first().click()]);
    const script = join(mkdtempSync(join(tmpdir(), "e2e-script-")), download.suggestedFilename());
    await download.saveAs(script);

    // Run the script in an empty folder, as a user would, and compare every file.
    const out = mkdtempSync(join(tmpdir(), "e2e-out-"));
    const run = spawnSync(process.execPath, [script], { cwd: out, encoding: "utf8" });
    expect(run.status, run.stdout + run.stderr).toBe(0);
    expect(run.stdout).toMatch(/verified/i);

    const found = new Map<string, string>();
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else found.set(name, readFileSync(p, "utf8"));
      }
    };
    walk(out);
    for (const [path, text] of Object.entries(files)) expect(found.get(path.split("/").pop()!), path).toBe(text);
    info.annotations.push({ type: "script", description: `${Object.keys(files).length} files rebuilt` });
  });
});
