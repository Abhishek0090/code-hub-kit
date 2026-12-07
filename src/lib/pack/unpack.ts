import { gunzipSync, zipSync, type Zippable } from "fflate";

/**
 * Unpacks generated scripts in the browser, so Uploaded Files can hand over the project itself.
 * A browser can't run a Node, Bash or PowerShell script, but each one carries its project as base64 gzip(tar):
 * this reads that payload directly and gets the same files the script would write.
 */

export interface UnpackedFile {
  path: string;
  data: Uint8Array;
  /** Unix permission bits, e.g. 0o755 for a script that must stay executable. */
  mode: number;
  mtime: number;
}

export interface UnpackedProject {
  files: UnpackedFile[];
  emptyDirs: string[];
}

export interface ScriptText {
  fileName: string;
  content: string;
}

/** Where each template keeps its payload (see templates/node.ts, bash.ts, powershell.ts). Base64 never holds ` or '. */
const PAYLOAD_PATTERNS = [
  /function payload\(\) \{\s*return `([^`]*)`/, // Node.js
  /\nP='([^']*)' #/, // Bash
  /\$Payload = @'\r?\n([\s\S]*?)\r?\n'@/, // PowerShell
];

function readPayload(script: ScriptText): Uint8Array {
  for (const pattern of PAYLOAD_PATTERNS) {
    const match = pattern.exec(script.content);
    if (!match) continue;
    const binary = atob(match[1].replace(/\s+/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  throw new Error(`${script.fileName} has no project inside it, so it can't be unpacked here.`);
}

/** Paths come from a shared store: refuse anything that could land outside the chosen folder. */
function cleanPath(raw: string): string {
  const path = raw.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
  if (!path || path.startsWith("/") || /^[A-Za-z]:/.test(path) || path.split("/").some((s) => s === "..")) {
    throw new Error(`The script holds an unsafe path (${raw}). Nothing was unpacked.`);
  }
  return path;
}

/** Reads the tar our generator writes: ustar headers plus pax "path" records for long or non-ASCII names. */
function readTar(buf: Uint8Array): UnpackedProject {
  const decoder = new TextDecoder();
  const project: UnpackedProject = { files: [], emptyDirs: [] };
  let offset = 0;
  let paxPath: string | null = null;

  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const field = (start: number, length: number) => {
      const raw = header.subarray(start, start + length);
      const end = raw.indexOf(0);
      return decoder.decode(end < 0 ? raw : raw.subarray(0, end));
    };
    const size = parseInt(field(124, 12).trim() || "0", 8);
    const type = header[156] ? String.fromCharCode(header[156]) : "0";
    const body = buf.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;

    if (type === "x") {
      const record = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(decoder.decode(body));
      if (record) paxPath = record[1];
      continue;
    }
    const prefix = field(345, 155);
    const name = paxPath ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
    paxPath = null;

    if (type === "5") project.emptyDirs.push(cleanPath(name));
    else if (type === "0") {
      project.files.push({
        path: cleanPath(name),
        data: body.slice(),
        mode: parseInt(field(100, 8).trim() || "644", 8) & 0o7777,
        mtime: parseInt(field(136, 12).trim() || "0", 8) * 1000,
      });
    }
  }
  return project;
}

/** Joins every part of a multi-part project. Give the scripts of one format only. */
export function unpackScripts(scripts: ScriptText[]): UnpackedProject {
  const byPath = new Map<string, UnpackedFile>();
  const emptyDirs = new Set<string>();
  for (const script of scripts) {
    const part = readTar(gunzipSync(readPayload(script)));
    for (const file of part.files) byPath.set(file.path, file);
    for (const dir of part.emptyDirs) emptyDirs.add(dir);
  }
  const files = [...byPath.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return { files, emptyDirs: [...emptyDirs] };
}

/** A .zip with the project inside one folder. Keeps the executable bit when it is unzipped on macOS or Linux. */
export function projectToZip(project: UnpackedProject, folder: string): Uint8Array {
  const entries: Zippable = {};
  for (const file of project.files) {
    entries[`${folder}/${file.path}`] = [
      file.data,
      { mtime: file.mtime > 0 ? file.mtime : undefined, os: 3, attrs: ((0o100000 | file.mode) << 16) >>> 0 },
    ];
  }
  for (const dir of project.emptyDirs) {
    if (!project.files.some((f) => f.path.startsWith(dir + "/"))) entries[`${folder}/${dir}/`] = new Uint8Array(0);
  }
  return zipSync(entries, { level: 6 });
}

/** Where the File System Access API exists (Chromium browsers). */
type FolderPicker = (options?: { mode?: "readwrite" }) => Promise<FileSystemDirectoryHandle>;
const folderPicker = (): FolderPicker | undefined =>
  (globalThis as unknown as { showDirectoryPicker?: FolderPicker }).showDirectoryPicker?.bind(globalThis);

export const canPickFolder = () => typeof window !== "undefined" && Boolean(folderPicker());

/** Must run straight from a click, before any await, or the browser refuses to open the picker. */
export function pickFolder(): Promise<FileSystemDirectoryHandle> {
  const pick = folderPicker();
  if (!pick) throw new Error("This browser can't write to a folder. Use the .zip option instead.");
  return pick({ mode: "readwrite" });
}

/** Writes the project into a new `folder` inside the one the user picked. Existing files with the same path are replaced. */
export async function writeProject(parent: FileSystemDirectoryHandle, folder: string, project: UnpackedProject) {
  const root = await parent.getDirectoryHandle(folder, { create: true });
  const open = async (segments: string[]) => {
    let dir = root;
    for (const segment of segments) dir = await dir.getDirectoryHandle(segment, { create: true });
    return dir;
  };
  for (const dir of project.emptyDirs) await open(dir.split("/"));
  for (const file of project.files) {
    const segments = file.path.split("/");
    const name = segments.pop()!;
    const handle = await (await open(segments)).getFileHandle(name, { create: true });
    const writable = await handle.createWritable();
    await writable.write(file.data as Uint8Array<ArrayBuffer>);
    await writable.close();
  }
}
