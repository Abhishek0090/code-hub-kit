import { expect, test } from "@playwright/test";
import { BASE } from "./helpers";

const origin = new URL(BASE).origin;

test.describe("search and sharing", () => {
  test("the landing page has a title, description, canonical link, social tags and structured data", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Code Hub: Developer tools that run in your browser/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{60,}/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /opengraph-image/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = blocks.flatMap((b) => JSON.parse(b)).map((o: { "@type": string }) => o["@type"]);
    expect(types).toEqual(expect.arrayContaining(["WebSite", "SoftwareApplication"]));
  });

  test("every tool has its own title and canonical link", async ({ page }) => {
    const titles = new Set<string>();
    for (const path of ["/project", "/run", "/convert/format", "/convert/image", "/privacy", "/terms"]) {
      await page.goto(path);
      titles.add(await page.title());
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${path}$`));
    }
    expect(titles.size).toBe(6);
  });

  test("the social card is a PNG", async ({ request }) => {
    const res = await request.get("/opengraph-image");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    expect((await res.body()).subarray(1, 4).toString()).toBe("PNG");
  });

  test("robots.txt keeps crawlers out of account pages and points at the sitemap", async ({ request }) => {
    const text = await (await request.get("/robots.txt")).text();
    for (const path of ["/api/", "/login", "/upload", "/scripts"]) expect(text).toContain(`Disallow: ${path}`);
    expect(text).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
  });

  test("the sitemap lists the public pages and nothing private", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(urls).toEqual(expect.arrayContaining(["/", "/project", "/run", "/convert/format", "/convert/image", "/privacy", "/terms"]));
    for (const hidden of ["/login", "/upload", "/scripts"]) expect(urls).not.toContain(hidden);
  });

  test("account pages are not indexed", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("the legal pages name the operator and show no 'not ready' warning", async ({ page }) => {
    test.skip(!process.env.E2E_AUTH, "needs SITE_OPERATOR and CONTACT_EMAIL, which scripts/e2e.ts sets");
    for (const path of ["/privacy", "/terms"]) {
      await page.goto(path);
      await expect(page.getByText("Not ready to publish")).toHaveCount(0);
      await expect(page.getByRole("article")).toContainText("Example Operator");
    }
    await page.goto("/privacy");
    await expect(page.getByRole("link", { name: "hello@example.com" }).first()).toHaveAttribute("href", "mailto:hello@example.com");
  });

  test("the legal pages describe what is switched off", async ({ page }) => {
    test.skip(!process.env.E2E_AUTH, "runs against the e2e build, where analytics and Sentry are off");
    await page.goto("/privacy");
    const text = await page.getByRole("article").innerText();
    expect(text).not.toMatch(/Plausible|Sentry|Anthropic/);
    expect(origin).toContain("localhost");
  });
});
