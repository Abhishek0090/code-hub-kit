import { expect, test } from "@playwright/test";
import { AUTH, fakeIp, uniqueEmail } from "./helpers";

test.skip(!AUTH, "creates accounts; scripts/e2e.ts turns on email sign-up for the test server");

test.describe("signing in through the page", () => {
  // Each test is its own visitor, so the sign-up limit (per IP) does not hit them.
  test.beforeEach(async ({ context }) => {
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": fakeIp() });
  });

  test("a signed-out visit to /upload goes to the login page, and signing up lands back on /upload", async ({ page }) => {
    await page.goto("/upload");
    await expect(page).toHaveURL(/\/login\?next=%2Fupload/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sign in to Code Hub");
    await expect(page.getByText(/By continuing you agree/)).toBeVisible();

    const email = uniqueEmail("ui");
    await page.getByRole("button", { name: "New here? Create an account" }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("ui-password-123");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/upload$/);
    const side = page.getByRole("complementary");
    await expect(side.getByText(email)).toBeVisible();
    await expect(side.getByRole("link", { name: "Sign in" })).toHaveCount(0);

    // Signed in, the account pages stay open after a reload.
    await page.reload();
    await expect(page).toHaveURL(/\/upload$/);

    await side.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/scripts");
    await expect(page).toHaveURL(/\/login\?next=%2Fscripts/);
  });

  test("a wrong password shows an error and does not sign in", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(uniqueEmail("nobody"));
    await page.getByLabel("Password").fill("whatever-123");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("the next= address cannot send you to another site", async ({ page }) => {
    await page.goto("/login?next=//evil.example.com");
    await page.getByRole("button", { name: "New here? Create an account" }).click();
    await page.getByLabel("Email").fill(uniqueEmail("redirect"));
    await page.getByLabel("Password").fill("redirect-pass-1");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/localhost.*\/project$/);
  });
});
