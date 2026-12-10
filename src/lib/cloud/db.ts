import { type Binary, type Collection, type Db } from "mongodb";
import { LIMITS } from "../limits";
import { mongoDb } from "../mongo";
import {
  DEFAULT_STORAGE_MB,
  MAX_UPLOAD_BYTES,
  STORAGE_HEADROOM,
  type CloudFile,
  type CloudStorage,
  type CloudUpload,
} from "./shared";

/** Server only. The connection pool is shared with accounts and rate limits (see ../mongo.ts). */

export interface UploadDoc {
  _id: string;
  /** Id of the account that made the upload. Only the owner can list, download or delete it. */
  owner: string;
  name: string;
  project: string;
  files: CloudFile[];
  size: number;
  status: "uploading" | "ready";
  createdAt: Date;
  expiresAt: Date;
}

export interface ChunkDoc {
  /** `${code}:${file}:${seq}` */
  _id: string;
  upload: string;
  file: number;
  seq: number;
  data: Binary;
  expiresAt: Date;
}

const g = globalThis as { __codeHubIndexes?: Promise<Db> };

export const cloudConfigured = () => Boolean(process.env.MONGODB_URI);

/** The database, with indexes created once per process. */
function db(): Promise<Db> {
  g.__codeHubIndexes ??= (async () => {
    const d = mongoDb();
    // TTL indexes: MongoDB deletes expired uploads and chunks on its own (checked about once a minute).
    await Promise.all([
      d.collection("uploads").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      d.collection("uploads").createIndex({ owner: 1, status: 1, createdAt: -1 }),
      d.collection("chunks").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      d.collection("chunks").createIndex({ upload: 1, file: 1, seq: 1 }),
    ]);
    return d;
  })().catch((err) => {
    g.__codeHubIndexes = undefined;
    throw err;
  });
  return g.__codeHubIndexes;
}

export async function collections(): Promise<{ uploads: Collection<UploadDoc>; chunks: Collection<ChunkDoc> }> {
  const d = await db();
  return { uploads: d.collection<UploadDoc>("uploads"), chunks: d.collection<ChunkDoc>("chunks") };
}

/**
 * Space as one account sees it: what it has used, and what it may still use. The cap is the smaller of the account's
 * own quota and what is left on the whole cluster (Atlas counts dataSize + indexSize from dbStats against its plan).
 */
export async function storage(owner: string): Promise<CloudStorage> {
  const d = await db();
  const stats = await d.stats();
  const platformLimit = (Number(process.env.CLOUD_STORAGE_MB) || DEFAULT_STORAGE_MB) * 1024 * 1024;
  const platformUsed = Number(stats.dataSize ?? 0) + Number(stats.indexSize ?? 0);
  const platformRoom = Math.max(0, Math.floor(platformLimit * STORAGE_HEADROOM) - platformUsed);

  const [mine] = await d
    .collection<UploadDoc>("uploads")
    .aggregate<{ bytes: number }>([
      { $match: { owner, expiresAt: { $gt: new Date() } } },
      { $group: { _id: null, bytes: { $sum: "$size" } } },
    ])
    .toArray();
  const used = mine?.bytes ?? 0;
  const quota = LIMITS.userQuotaBytes();
  return {
    used,
    usable: Math.min(quota, used + platformRoom),
    limit: quota,
    maxUpload: Math.min(MAX_UPLOAD_BYTES, quota),
  };
}

export function toCloudUpload(doc: UploadDoc): CloudUpload {
  return {
    code: doc._id,
    name: doc.name,
    project: doc.project,
    files: doc.files,
    size: doc.size,
    createdAt: doc.createdAt.toISOString(),
    expiresAt: doc.expiresAt.toISOString(),
  };
}

/**
 * Runs a route handler against the database: 503 when MONGODB_URI is unset, 502 when MongoDB can't be reached.
 */
export async function withCloud(handler: () => Promise<Response>): Promise<Response> {
  if (!cloudConfigured()) {
    return Response.json({ error: "Cloud upload needs MONGODB_URI in .env.local." }, { status: 503 });
  }
  try {
    return await handler();
  } catch (err) {
    console.error("[cloud]", err);
    const message = err instanceof Error ? err.message : String(err);
    const hint = /querySrv/.test(message)
      ? " Your DNS refuses the SRV lookup. Set MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1 in .env.local and restart, or use Atlas's non-SRV connection string (see docs/11-cloud-scripts.md)."
      : "";
    return Response.json({ error: `Database error: ${message}${hint}` }, { status: 502 });
  }
}

export const noStore = { "Cache-Control": "no-store" };
