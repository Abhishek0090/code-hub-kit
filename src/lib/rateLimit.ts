import { waitText } from "./limits";
import { mongoDb } from "./mongo";

/**
 * Fixed-window counters in MongoDB, so every serverless instance shares one count. A window is `windowSec` long and
 * starts at a multiple of it. MongoDB removes old counters on its own through a TTL index.
 */
interface Counter {
  _id: string;
  n: number;
  expiresAt: Date;
}

export interface LimitResult {
  ok: boolean;
  limit: number;
  remaining: number;
  resetAt: Date;
}

let indexReady: Promise<unknown> | undefined;

/** Counts one use of `key` (for example `run:<userId>`) and says whether it is still within `limit` per window. */
export async function consume(key: string, limit: number, windowSec: number, now = Date.now()): Promise<LimitResult> {
  const counters = mongoDb().collection<Counter>("limits");
  indexReady ??= counters.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((err) => {
    indexReady = undefined;
    throw err;
  });
  await indexReady;

  const slot = Math.floor(now / (windowSec * 1000));
  const resetAt = new Date((slot + 1) * windowSec * 1000);
  // Two first requests can race to create the counter; the loser retries once and increments it.
  for (let attempt = 0; ; attempt++) {
    try {
      const doc = await counters.findOneAndUpdate(
        { _id: `${key}:${slot}` },
        { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date(resetAt.getTime() + 60_000) } },
        { upsert: true, returnDocument: "after" },
      );
      const n = doc?.n ?? 1;
      return { ok: n <= limit, limit, remaining: Math.max(0, limit - n), resetAt };
    } catch (err) {
      if ((err as { code?: number }).code !== 11000 || attempt > 0) throw err;
    }
  }
}

/** 429 response that says what was limited and when it resets. */
export function tooMany(result: LimitResult, what: string): Response {
  const seconds = Math.max(1, Math.ceil((result.resetAt.getTime() - Date.now()) / 1000));
  return Response.json(
    { error: `${what} Try again in ${waitText(seconds)}.` },
    { status: 429, headers: { "Retry-After": String(seconds), "Cache-Control": "no-store" } },
  );
}
