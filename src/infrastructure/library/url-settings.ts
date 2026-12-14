import "server-only";
import { neon } from "@neondatabase/serverless";
import { LibraryError } from "@/domain/qr-library";
export const customURLCapabilityQuery = `SELECT EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema='public' AND table_name='qr_runtime'
    AND column_name='public_id' AND data_type='text'
) AS supported`;
export async function supportsCustomURL() {
  if (!process.env.DATABASE_URL) throw new LibraryError("unavailable");
  const [row] = await neon(process.env.DATABASE_URL).query(customURLCapabilityQuery);
  return row.supported === true;
}
export async function requireCustomURL() {
  if (!await supportsCustomURL()) throw new LibraryError("urlSetupRequired");
}
export function urlWriteError(error: unknown): never {
  const e = error as { code?: string; constraint?: string };
  if (e.code === "23505" && ["qr_runtime_public_id_key", "qr_public_ids_pkey"].includes(e.constraint ?? "")) throw new LibraryError("urlTaken");
  throw error;
}
