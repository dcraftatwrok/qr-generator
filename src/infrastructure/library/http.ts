import "server-only";
import { readBodyBytes, RequestBodyError } from "@/infrastructure/http/body";
import { auth, getCurrentSession } from "@/infrastructure/auth/server";
import { LibraryError } from "@/domain/qr-library";
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
export async function libraryRequest(request: Request, run: (owner: string) => Promise<Response>, contentType = "application/json") {
  try {
    if (!['GET','HEAD'].includes(request.method)) {
      // Next's proxy normalizes request.url to localhost in development. Compare
      // the browser Origin to the actual Host header; never trust forwarded-host.
      if (request.headers.get('origin') !== `${new URL(request.url).protocol}//${request.headers.get('host')}` || request.headers.get('sec-fetch-site') === 'cross-site') throw new LibraryError('forbidden');
      if (request.headers.get('content-type')?.split(';')[0].trim() !== contentType) throw new LibraryError('invalid');
    }
    const user = auth && (await getCurrentSession()).data?.user;
    if (!user) throw new LibraryError('unauthorized');
    return await run(user.id);
  } catch (error) {
    if (error instanceof LibraryError && error.code === 'unavailable' && process.env.NODE_ENV === 'development') {
      console.error('Library unavailable', { databaseConfigured: Boolean(process.env.DATABASE_URL) });
    }
    if (!(error instanceof LibraryError) && process.env.NODE_ENV === 'development') {
      // Log only classifications, never raw errors/SQL/URLs or user data.
      const e = error as { name?: string; code?: string; message?: string; cause?: { code?: string } };
      const category = e.message?.includes('transaction() expects') ? 'invalid-transaction'
        : /fetch|connect/i.test(e.message ?? '') ? 'connection'
        : /listFolders.*not a function/.test(e.message ?? '') ? 'repository-method'
        : /is not a function/.test(e.message ?? '') ? 'method-unavailable' : 'unexpected';
      console.error('Library request failed', { category, type: e.name === 'TypeError' ? 'TypeError' : 'Error',
        code: /^[A-Z0-9_]{5,30}$/.test(e.code ?? '') ? e.code : undefined,
        cause: /^[A-Z0-9_]{5,30}$/.test(e.cause?.code ?? '') ? e.cause?.code : undefined });
    }
    const code = error instanceof LibraryError ? error.code : 'unavailable';
    const status = { invalid:400, missing:404, conflict:409, unauthorized:401, forbidden:403, tooLarge:413, unavailable:503, limit:409, folderDepth:400, folderSetupRequired:503, urlTaken:409, urlLocked:409, urlSetupRequired:503 }[code];
    return json({ code }, status);
  }
}
export async function readRequestBytes(request: Request, maxBytes: number): Promise<Uint8Array> {
  try { return await readBodyBytes(request, maxBytes); }
  catch (error) { if (error instanceof RequestBodyError) throw new LibraryError(error.status === 413 ? 'tooLarge' : 'invalid'); throw error; }
}
export const QR_INPUT_MAX_BYTES = 96 * 1024;
export async function readInput(request: Request, maxBytes = 16384): Promise<Record<string, unknown>> {
  const bytes = await readRequestBytes(request,maxBytes);
  try { const value=JSON.parse(new TextDecoder().decode(bytes)); if(!value||typeof value!=='object'||Array.isArray(value)) throw new Error(); return value; } catch { throw new LibraryError('invalid'); }
}
