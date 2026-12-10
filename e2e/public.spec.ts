import { expect, test, type Page } from "@playwright/test";

const PAGES: [path: string, heading: RegExp][] = [
  ["/", /Developer tools that run in your browser/],
  ["/project", /Project to Script/],
  ["/run", /Run Code/],
  ["/convert/format", /Format Convert/],
  ["/convert/image", /PNG|SVG/],
  ["/privacy", /Privacy policy/],
  ["/terms", /Terms of use/],
  ["/login", /Sign in to/],
];

/** Collects the page's own errors, which is where hydration problems show up. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  return problems;
}

test.describe("public pages", () => {
  for (const [path, heading] of PAGES) {
    test(`${path} opens with no errors`, async ({ page }) => {
      const problems = watch(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
      await page.waitForLoadState("networkidle");
      expect(problems).toEqual([]);
    });
  }

  test("the landing page leads into the tools", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Open the tools" }).first().click();
    await expect(page).toHaveURL(/\/project$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Project to Script");
  });

  test("the footer and the sidebar reach the legal pages", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Privacy policy" }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await page.goto("/project");
    await page.getByRole("complementary").getByRole("link", { name: "Terms" }).click();
    await expect(page).toHaveURL(/\/terms$/);
  });

  test("the sidebar offers sign-in and no removed features", async ({ page }) => {
    await page.goto("/project");
    const side = page.getByRole("complementary");
    await expect(side.getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(side.getByRole("link", { name: /AI Code Convert/ })).toHaveCount(0);
    const res = await page.goto("/convert/ai");
    expect(res?.status()).toBe(404);
  });

  test("no request leaves the site (no analytics or error reporting without keys)", async ({ page }) => {
    const hosts = new Set<string>();
    page.on("request", (r) => hosts.add(new URL(r.url()).hostname));
    for (const path of ["/", "/project", "/run", "/convert/format", "/privacy"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
    }
    expect([...hosts]).toEqual(["localhost"]);
  });
});
