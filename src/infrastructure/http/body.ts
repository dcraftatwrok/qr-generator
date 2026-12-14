export class RequestBodyError extends Error {
  constructor(public readonly status: 400 | 413) { super("Invalid request body"); }
}
export async function readBodyBytes(request: Request, maxBytes: number): Promise<Uint8Array> {
  const reader = request.body?.getReader(); if (!reader) throw new RequestBodyError(400);
  const chunks: Uint8Array[] = []; let length = 0;
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    length += value.length;
    if (length > maxBytes) { void reader.cancel(); throw new RequestBodyError(413); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}
