import { expect, test } from "@playwright/test";
import { client } from "./helpers";

test.describe("signed out", () => {
  test("account APIs answer 401 and the removed AI route is gone", async () => {
    const c = await client();
    for (const [method, path] of [
      ["get", "/api/scripts"],
      ["post", "/api/scripts"],
      ["post", "/api/run"],
      ["get", "/api/scripts/ABCDEF/chunks/0/0"],
    ] as const) {
      const res = await c[method](path, method === "post" ? { data: { language: "go", code: "x", name: "x", files: [] } } : undefined);
      expect(res.status(), `${method} ${path}`).toBe(401);
    }
    expect((await c.post("/api/convert", { data: { code: "print(1)", to: "Go" } })).status()).toBe(404);
  });

  test("a forged session cookie does not get in", async () => {
    const c = await client();
    const res = await c.get("/api/scripts", { headers: { Cookie: "better-auth.session_token=forged.value" } });
    expect(res.status()).toBe(401);
  });

  test("account pages redirect to the login page and remember where you were going", async () => {
    const c = await client();
    for (const path of ["/upload", "/scripts"]) {
      const res = await c.get(path);
      expect(res.status(), path).toBe(307);
      expect(res.headers().location).toContain(`/login?next=${encodeURIComponent(path)}`);
    }
  });

  test("/api/status reports what is configured without secrets", async () => {
    const c = await client();
    const body = await (await c.get("/api/status")).json();
    expect(Object.keys(body).sort()).toEqual(["accounts", "cloud", "piston", "providers"]);
    expect(JSON.stringify(body)).not.toMatch(/mongodb|secret/i);
  });
});
