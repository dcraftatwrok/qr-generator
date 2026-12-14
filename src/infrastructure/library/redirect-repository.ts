import "server-only";
import { neon } from "@neondatabase/serverless";
import type { QRRedirectRepository, PublicQR } from "@/application/qr-redirect";
import { supportsCustomURL } from "./url-settings";
import { LibraryError, isId } from "@/domain/qr-library";
const db=()=>{if(!process.env.DATABASE_URL)throw new LibraryError("unavailable");return neon(process.env.DATABASE_URL);};
export const redirectRepository:QRRedirectRepository={
 async get(publicId){if (!isId(publicId) && !await supportsCustomURL()) return null; const [row]=await db()`SELECT q.owner_id AS "ownerId",q.id,q.version,q.name,q.config,r.password_hash AS "passwordHash" FROM qr_runtime r JOIN saved_qr q ON q.id=r.qr_id WHERE r.public_id=${publicId}`;return row as PublicQR??null;},
 async reserveScan(publicId,version,max){const rows=await db()`UPDATE qr_runtime r SET scan_count=scan_count+1 FROM saved_qr q WHERE r.public_id=${publicId} AND q.id=r.qr_id AND q.version=${version} AND (${max}::bigint IS NULL OR r.scan_count<${max}) RETURNING r.qr_id`;return rows.length===1;},
 async allowPasswordAttempt(publicId){const rows=await db()`UPDATE qr_runtime SET password_failures=CASE WHEN failure_window<now()-interval '1 minute' THEN 1 ELSE password_failures+1 END,failure_window=CASE WHEN failure_window<now()-interval '1 minute' THEN now() ELSE failure_window END WHERE public_id=${publicId} AND (password_failures<10 OR failure_window<now()-interval '1 minute') RETURNING qr_id`;return rows.length===1;},
};
