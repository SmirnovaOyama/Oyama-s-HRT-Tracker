/** Decompressed share snapshots stay small enough for a viewer's tab. */
export const MAX_DECOMPRESSED_SHARE_BYTES = 20 * 1024 * 1024;

/**
 * Local backup import is user-initiated and may carry more than a share
 * snapshot, but it still must not let a file expand without a ceiling.
 */
export const MAX_DECOMPRESSED_BACKUP_BYTES = 64 * 1024 * 1024;

const limitBytes = (limit: number): TransformStream<Uint8Array, Uint8Array> => {
    let total = 0;
    return new TransformStream({
        transform(chunk, controller) {
            total += chunk.byteLength;
            if (total > limit) {
                controller.error(new Error('decompressed output is too large'));
                return;
            }
            controller.enqueue(chunk);
        },
    });
};

/**
 * Pipe bytes through a (de)compression stream, optionally stopping as soon as
 * the output crosses a byte ceiling. The ceiling is checked before a chunk is
 * enqueued, so the caller's buffer never grows past the limit by more than the
 * decompressor's current chunk.
 */
export async function pipeThrough(
    bytes: Uint8Array,
    stream: CompressionStream | DecompressionStream,
    maxOutputBytes?: number,
): Promise<Uint8Array> {
    let output: ReadableStream<Uint8Array> = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
    if (maxOutputBytes !== undefined) output = output.pipeThrough(limitBytes(maxOutputBytes));
    return new Uint8Array(await new Response(output).arrayBuffer());
}

/** Gzip decompression with a hard, streaming output ceiling. */
export async function decompressGzipWithLimit(bytes: Uint8Array, maxOutputBytes: number): Promise<Uint8Array> {
    if (!forceFallbackForTests && typeof DecompressionStream !== 'undefined') {
        return pipeThrough(bytes, new DecompressionStream('gzip'), maxOutputBytes);
    }
    return decompressGzipWithFallback(bytes, maxOutputBytes);
}

let forceFallbackForTests = false;

/** Test hook: exercise the path used by browsers without DecompressionStream. */
export function setDecompressionFallbackForTests(on: boolean): void {
    forceFallbackForTests = on;
}

/**
 * Tor Browser and older engines may not expose DecompressionStream. fflate is
 * loaded on demand so it stays out of the application shell and the PWA
 * precache; the byte ceiling is enforced per output chunk, not after the whole
 * payload has already been buffered. The fallback is synchronous because it
 * also runs where Web Workers are unavailable; the native path is used
 * whenever the browser provides it.
 */
async function decompressGzipWithFallback(bytes: Uint8Array, maxOutputBytes: number): Promise<Uint8Array> {
    if (bytes.byteLength < 18 || bytes[0] !== 0x1f || bytes[1] !== 0x8b || bytes[2] !== 0x08) {
        throw new Error('invalid gzip input');
    }
    const { Gunzip } = await import('fflate');
    return new Promise<Uint8Array>((resolve, reject) => {
        const chunks: Uint8Array[] = [];
        let total = 0;
        let settled = false;
        const gunzip = new Gunzip((chunk, final) => {
            if (settled) return;
            if (chunk) {
                total += chunk.byteLength;
                if (total > maxOutputBytes) {
                    settled = true;
                    reject(new Error('decompressed output is too large'));
                    throw new Error('decompressed output is too large');
                }
                chunks.push(chunk);
            }
            if (!final) return;
            settled = true;
            const output = new Uint8Array(total);
            let offset = 0;
            for (const part of chunks) {
                output.set(part, offset);
                offset += part.byteLength;
            }
            resolve(output);
        });
        try {
            gunzip.push(bytes, true);
        } catch (error) {
            if (!settled) {
                settled = true;
                reject(error instanceof Error ? error : new Error('gzip decompression failed'));
            }
        }
    });
}
