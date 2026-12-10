import dns from "node:dns";
import { MongoClient, type Db } from "mongodb";

/**
 * Server only. One MongoDB client (and connection pool) per process, shared by accounts, cloud uploads and rate
 * limits. Dev hot reloads reuse it through globalThis. The driver connects on first use, so creating it here is cheap.
 */
const g = globalThis as { __codeHubClient?: MongoClient };

export function mongoClient(): MongoClient {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set.");
  if (!g.__codeHubClient) {
    // mongodb+srv:// needs an SRV DNS lookup, which some local resolvers refuse (querySrv ECONNREFUSED).
    // Opt-in only: this sends the lookup of your cluster's host name to the DNS servers you list.
    const dnsServers = (process.env.MONGODB_DNS_SERVERS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (dnsServers.length) dns.setServers(dnsServers);
    g.__codeHubClient = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
  }
  return g.__codeHubClient;
}

export const mongoDb = (): Db => mongoClient().db(process.env.MONGODB_DB || "codehub");
