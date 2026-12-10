# Format Convert

Deterministic data-format converters that run in the browser. Nothing is sent to a server.

## Page (`src/app/(tools)/convert/format/page.tsx`)

Pick a converter from the chips. The input editor resets to that converter's sample. Output updates as you type: an
effect runs the converter on every change, and the `cancelled` flag drops results that arrive after newer input.
Errors (for example invalid JSON) show under the output.

## Converters (`src/lib/convert/formats.ts`)

Each converter is `{ id, label, from, to, inLang, outLang, sample, run }`, where `run(text)` returns text (or a
promise) and throws on bad input.

| Converter | How |
| --- | --- |
| JSON to YAML, YAML to JSON | The `yaml` package |
| JSON to TypeScript types | Own inference (below) |
| TypeScript to JavaScript | `sucrase` (types and JSX transforms; JSX is preserved) |
| CSV to JSON | Own RFC 4180 parser: quoted fields, `""` escapes, newlines inside quotes, CRLF |
| JSON to CSV | Union of all keys as columns; nested values become JSON strings; cells quoted when needed |
| Format JSON, Minify JSON | `JSON.stringify` with and without indentation |
| Text to Base64, Base64 to Text | UTF-8 safe (TextEncoder/TextDecoder); decoding also accepts URL-safe Base64 |
| URL encode, URL decode | `encodeURIComponent` / `decodeURIComponent` (decode also turns `+` into a space) |

**JSON to TypeScript types** walks the sample:

- Each object becomes an `export interface`, named from its key in PascalCase (`owner` becomes `Owner`).
- For arrays of objects, all elements are merged, and a key missing from some elements becomes optional (`notes?`).
  The interface is named in the singular (`releases` gives `Release`).
- Objects with identical bodies share one interface.
- Mixed arrays become unions (`(string | number)[]`), empty arrays `unknown[]`.
- A top-level array or primitive gets `export type Root = ...`.

## Adding a converter

Append an object to `CONVERTERS`. It shows up as a chip automatically. Use `inLang`/`outLang` values that
`highlighter()` knows (`json`, `yaml`, `typescript`, `javascript`, `text`, ...).
