/**
 * Per-account limits for the features that cost money or storage. Each can be changed with an environment variable,
 * so you can raise them for a paid plan later without touching code.
 */
const num = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const LIMITS = {
  /** Server-side Run Code requests (Piston) per account per hour. */
  runPerHour: () => num("RUN_HOURLY_LIMIT", 60),
  /** New uploads an account may start per hour. */
  uploadsPerHour: () => num("UPLOADS_HOURLY_LIMIT", 20),
  /** Bytes one account may keep in the cloud at once. */
  userQuotaBytes: () => num("USER_QUOTA_MB", 100) * 1024 * 1024,
  /** Uploads (finished or not) one account may hold at once. */
  maxUploadsKept: () => num("MAX_UPLOADS_KEPT", 30),
};

/** "4 minutes", "1 hour 5 minutes": how long until a window resets, for error messages. */
export function waitText(seconds: number): string {
  if (seconds < 90) return `${Math.max(1, Math.round(seconds))} seconds`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 90) return `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hours} hour${hours > 1 ? "s" : ""}${rest ? ` ${rest} minutes` : ""}`;
}
