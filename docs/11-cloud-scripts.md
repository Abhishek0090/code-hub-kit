# Cloud scripts

Upload to cloud hands generated scripts from one device to another through MongoDB. On the first device, generate
scripts on Project to Script and choose **Upload to cloud**. On the second, open **Uploaded Files** in the sidebar
and choose **Download...**. The download is checked with SHA-256, then the upload is deleted. **Upload Files** does
the same for any files, which download as they are.

Uploads are private to the account that made them. Sign in with the same account on the second device. Another
account can't list, download or delete your upload, even with its code (the API answers 404).

It is off until `MONGODB_URI` is set, and it needs sign-in to be set up too (see 05-authentication.md). Without them
the upload panel and the page explain how to turn it on.

## Setup

1. Create a free MongoDB Atlas cluster and a database user.
2. Under Network Access, allow your server. On Vercel the outgoing IPs change, so allow `0.0.0.0/0`.
3. Set `MONGODB_URI` to the cluster's connection string in `.env.local` (or Vercel's environment variables) and
   restart. `MONGODB_DB` picks the database name (default `codehub`).

The first request creates the indexes. No other setup is needed.

### Connection problems

| Error | Cause and fix |
| --- | --- |
| `querySrv ECONNREFUSED _mongodb._tcp...` | Your DNS resolver refuses the SRV lookup that `mongodb+srv://` needs (common with a local resolver at `127.0.0.1`, some VPNs and routers). Set `MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1` and restart, or in Atlas choose Connect > Drivers > Node.js, pick the older "2.2.12 or later" string and use that `mongodb://host1,host2,host3/...` form, which needs no SRV lookup. |
| `connection <monitor> to ...:27017 closed` | The host was found but Atlas closed the connection: your IP isn't under Network Access. Add it (or `0.0.0.0/0`) and wait a minute. A firewall that blocks or inspects outgoing port 27017 looks the same. |
| `bad auth` / `Authentication failed` | Wrong database user or password. Special characters in the password must be URL-encoded (`@` is `%40`). |

## Limits

| Limit | Value | Where |
| --- | --- | --- |
| Platform storage | 512 MB (Atlas free tier). `CLOUD_STORAGE_MB` changes it for a paid cluster. | `DEFAULT_STORAGE_MB` in `shared.ts` |
| Usable share | 90% of platform storage. Uploads are refused past it (HTTP 507), leaving room for BSON and index overhead. | `STORAGE_HEADROOM` |
| Per account | 100 MB of stored uploads (HTTP 413 past it). `USER_QUOTA_MB` changes it. | `LIMITS.userQuotaBytes` in `limits.ts` |
| Uploads kept | 30 per account at a time (HTTP 409). `MAX_UPLOADS_KEPT` changes it. | `LIMITS.maxUploadsKept` |
| Upload rate | 20 new uploads an hour per account (HTTP 429). `UPLOADS_HOURLY_LIMIT` changes it. | `LIMITS.uploadsPerHour` |
| Per upload | 50 MB for all script files together, or the account's quota if that is smaller (HTTP 413) | `MAX_UPLOAD_BYTES` |
| Kept for | 72 hours if nobody downloads it | `KEEP_HOURS` |
| Unfinished upload | Deleted after 60 minutes | `PENDING_MINUTES` |

The space bar shows the signed-in account's own use against its quota. Platform storage is read from `dbStats`
(`dataSize + indexSize`), the same figure Atlas counts against the free tier. The bar's limit is the smaller of the
account quota and what the platform has left.

## How it works

Vercel functions accept and return at most 4.5 MB per request, so every file moves in 2 MB chunks
(`CHUNK_BYTES`).

```text
browser                                   /api/scripts                     MongoDB
POST   /api/scripts {name, files+sha256} -> check limits, pick code     -> uploads {status: uploading}
PUT    /api/scripts/CODE/chunks/F/S      -> check chunk size            -> chunks {data}
PATCH  /api/scripts/CODE                 -> re-hash every file          -> status: ready, expiresAt +72 h
GET    /api/scripts                      -> list ready uploads + storage
GET    /api/scripts/CODE/chunks/F/S      -> raw bytes
DELETE /api/scripts/CODE                 -> upload and its chunks
```

Every route starts with `requireUser()`: no session gives 401, and every query filters on the caller's `owner`, so
someone else's code gives 404, not 403.

| Collection | Holds |
| --- | --- |
| `uploads` | One document per upload. `_id` is the 6-character code. `owner` (the account's user id), reference name, project name, file list with sizes and SHA-256, status, `expiresAt`. |
| `chunks` | One document per 2 MB chunk: `_id` `CODE:file:seq`, the bytes, `expiresAt`. |

Both collections have a TTL index on `expiresAt`, so MongoDB removes expired documents on its own (about once a
minute).

### Download and cleanup

**Download** fetches every chunk, joins them, and checks each file's SHA-256 against the value recorded at upload.
Only when all files pass does it save them (one file as-is, several as a `.zip`) and, with **Delete from cloud after
download** ticked, call `DELETE`. If a check fails, nothing is deleted.

### Download choices

**Download...** on an uploaded project opens a choice:

| Choice | Result |
| --- | --- |
| Project folder | Asks for a folder, then writes the project into a new `<project>` folder inside it. Chrome, Edge and other Chromium browsers only (File System Access API). The picker opens first, straight from the click, before the download starts. |
| Project as .zip | Saves `<project>.zip` with the project inside one `<project>` folder. Keeps the executable bit on macOS and Linux. Works in every browser. |
| Script only | Saves the script files as uploaded (several as one .zip), to run with `node`, `bash` or PowerShell on the other machine. |

A browser can't run a Node, Bash or PowerShell script, so the first two don't run it. Each script carries its project
as base64 gzip(tar), and `src/lib/pack/unpack.ts` reads that payload directly, which gives the same files the script
would write. It uses one format only (Node, else Bash, else PowerShell) and every part of it, so it downloads the
least it needs. Paths that are absolute, hold `..` or start with a drive letter are refused before anything is
written. Uploaded files that aren't scripts skip the choice and download as they are.

**Save** in the Files table downloads one file and never deletes, for picking one format out of several.

The browser can't confirm the file was written to disk, so "success" means the bytes arrived intact and the save was
started.

## Security

The site needs a sign-in (see 05-authentication.md), but there is one shared login: everyone who can sign in can see
the list, download and delete every upload. Scripts leave out files that may hold secrets (see
04-project-to-script.md), but they still contain source code. If that is too open, leave `MONGODB_URI` unset.

## Code map

| File | Role |
| --- | --- |
| `src/lib/cloud/shared.ts` | Limits, types, code format. Used by browser and server. |
| `src/lib/cloud/db.ts` | Server only: connection, indexes, storage figures, error handling (`withCloud`) |
| `src/lib/cloud/client.ts` | Browser: chunked upload, verified download, delete |
| `src/app/api/scripts/` | The routes above |
| `src/components/CloudUploadPanel.tsx` | Upload panel under the generated scripts |
| `src/components/CloudScripts.tsx` | The Uploaded Files page and its download choice |
| `src/components/FileUpload.tsx` | The Upload Files page |
| `src/lib/pack/unpack.ts` | Reads a script's project back out in the browser: tar reader, .zip builder, folder writer |
