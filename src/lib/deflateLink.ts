import { fromBase64Url, toBase64Url } from './base64url.ts'

// Transport of the compressed import links (Soldi, Siti, screen time, automatic habits):
// JSON text <-> base64url(deflate-raw(UTF-8)). Shared by the app and the scripts that print the links.
// Pure apart from CompressionStream/DecompressionStream (browsers and node 22+).

/** Uncompressed JSON cap, so a crafted link can't inflate into something huge. */
const MAX_JSON_CHARS = 2_000_000

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

/** The `d` parameter for a JSON text. */
export async function deflateParam(json: string): Promise<string> {
  return toBase64Url(await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw')))
}

/** The JSON text of a `d` parameter, or why it can't be read. Never parses the JSON. */
export async function inflateParam(
  d: string,
  maxChars = MAX_JSON_CHARS,
): Promise<{ ok: true; text: string } | { ok: false; errors: string[] }> {
  const bytes = fromBase64Url(d.trim())
  if (!bytes) return { ok: false, errors: ['The import link is damaged (not base64url)'] }
  if (typeof DecompressionStream === 'undefined')
    return { ok: false, errors: ['This browser cannot open compressed links (needs iOS 16.4 or later)'] }
  try {
    const raw = await pipe(bytes, new DecompressionStream('deflate-raw'))
    if (raw.length > maxChars) return { ok: false, errors: ['The import link is too large once unpacked'] }
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(raw) }
  } catch {
    return { ok: false, errors: ['The import link is damaged (cannot unpack it)'] }
  }
}
