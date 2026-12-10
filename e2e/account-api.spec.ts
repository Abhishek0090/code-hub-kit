import { expect, test } from "@playwright/test";
import { AUTH, client, fileEntry, signUp } from "./helpers";

test.skip(!AUTH, "creates accounts and needs the small limits that scripts/e2e.ts sets");

// One flow, in order: alice uploads, bob tries to reach it, then the limits.
test.describe.serial("accounts, private uploads and limits", () => {
  const bytes = Buffer.from("hello from alice");
  let code = "";

  test("a signed-in account starts with an empty space and its own quota", async () => {
    const alice = await client();
    await signUp(alice, "alice");
    const res = await alice.get("/api/scripts");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.uploads).toEqual([]);
    expect(body.storage.limit).toBe(1024 * 1024);
  });

  test("an upload is stored, listed and downloaded intact, only for its owner", async () => {
    const alice = await client();
    await signUp(alice, "alice");
    const bob = await client();
    await signUp(bob, "bob");

    const start = await alice.post("/api/scripts", { data: { name: "alice file", project: "alice file", files: [fileEntry("a.txt", bytes)] } });
    expect(start.status()).toBe(201);
    code = (await start.json()).code;
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
    expect((await alice.put(`/api/scripts/${code}/chunks/0/0`, { data: bytes, headers: { "Content-Type": "application/octet-stream" } })).status()).toBe(204);
    expect((await alice.patch(`/api/scripts/${code}`)).status()).toBe(200);

    const list = await (await alice.get("/api/scripts")).json();
    expect(list.uploads.map((u: { code: string }) => u.code)).toEqual([code]);
    expect(list.storage.used).toBe(bytes.length);
    const down = await alice.get(`/api/scripts/${code}/chunks/0/0`);
    expect(Buffer.from(await down.body()).equals(bytes)).toBe(true);

    // Bob can't see it, fetch it, change it or delete it, even knowing the code.
    expect((await (await bob.get("/api/scripts")).json()).uploads).toEqual([]);
    expect((await bob.get(`/api/scripts/${code}`)).status()).toBe(404);
    expect((await bob.get(`/api/scripts/${code}/chunks/0/0`)).status()).toBe(404);
    expect((await bob.delete(`/api/scripts/${code}`)).status()).toBe(404);
    expect((await bob.patch(`/api/scripts/${code}`)).status()).toBe(404);
    expect((await bob.put(`/api/scripts/${code}/chunks/0/0`, { data: Buffer.from("evil") })).status()).toBe(404);
    const again = await alice.get(`/api/scripts/${code}/chunks/0/0`);
    expect(Buffer.from(await again.body()).equals(bytes)).toBe(true);
  });

  test("an upload bigger than the account quota is refused", async () => {
    const bob = await client();
    await signUp(bob, "bob");
    const big = { ...fileEntry("big.bin", bytes), size: 2 * 1024 * 1024, sha256: "0".repeat(64) };
    const res = await bob.post("/api/scripts", { data: { name: "big", files: [big] } });
    expect(res.status()).toBe(413);
  });

  test("starting too many uploads in an hour is limited per account", async () => {
    const carol = await client();
    await signUp(carol, "carol");
    const dave = await client();
    await signUp(dave, "dave");

    const statuses: number[] = [];
    let last;
    for (let i = 0; i < 6; i++) {
      last = await carol.post("/api/scripts", { data: { name: `n${i}`, files: [fileEntry(`n${i}.txt`, bytes)] } });
      statuses.push(last.status());
      if (last.status() !== 201) break;
    }
    expect(statuses).toEqual([201, 201, 201, 201, 429]); // UPLOADS_HOURLY_LIMIT=4
    expect(Number(last!.headers()["retry-after"])).toBeGreaterThan(0);
    expect((await last!.json()).error).toMatch(/Try again in/);
    expect((await dave.post("/api/scripts", { data: { name: "ok", files: [fileEntry("b.txt", bytes)] } })).status()).toBe(201);
  });

  test("server-side runs are limited per account (the run server here is a dead address)", async () => {
    const erin = await client();
    await signUp(erin, "erin");
    const statuses: number[] = [];
    for (let i = 0; i < 3; i++) statuses.push((await erin.post("/api/run", { data: { language: "go", code: "package main" } })).status());
    expect(statuses).toEqual([502, 502, 429]); // RUN_HOURLY_LIMIT=2; 502 = the run server could not be reached
    const bad = await erin.post("/api/run", { data: { language: "", code: "" } });
    expect(bad.status()).toBe(400);
  });

  test("signing out ends the session and a second device can sign in and find the upload", async () => {
    const frank = await client();
    const { email, password } = await signUp(frank, "frank");
    const start = await frank.post("/api/scripts", { data: { name: "f", files: [fileEntry("f.txt", bytes)] } });
    const fcode = (await start.json()).code;
    await frank.put(`/api/scripts/${fcode}/chunks/0/0`, { data: bytes });
    await frank.patch(`/api/scripts/${fcode}`);

    expect((await frank.post("/api/auth/sign-out", { data: {} })).ok()).toBe(true);
    expect((await frank.get("/api/scripts")).status()).toBe(401);
    expect((await frank.get("/upload")).status()).toBe(307);

    const phone = await client();
    const wrong = await phone.post("/api/auth/sign-in/email", { data: { email, password: "not-the-password" } });
    expect(wrong.status()).toBeGreaterThanOrEqual(400);
    expect((await phone.get("/api/scripts")).status()).toBe(401);
    expect((await phone.post("/api/auth/sign-in/email", { data: { email, password } })).ok()).toBe(true);
    const list = await (await phone.get("/api/scripts")).json();
    expect(list.uploads.some((u: { code: string }) => u.code === fcode)).toBe(true);
    expect((await phone.delete(`/api/scripts/${fcode}`)).status()).toBe(204);
  });

  test("sign-ups from one address are limited, and another address is not affected", async () => {
    const busy = await client("203.0.113.7");
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const res = await busy.post("/api/auth/sign-up/email", { data: { email: `limit-${i}-${Date.now()}@example.com`, password: "limit-password-1", name: "x" } });
      statuses.push(res.status());
    }
    expect(statuses.slice(0, 5).every((s) => s === 200)).toBe(true); // 5 a minute
    expect(statuses.slice(5)).toEqual([429, 429]);
    const other = await client("203.0.113.8");
    await signUp(other, "grace");
  });
});
