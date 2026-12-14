import { sanitizeSavedLogo } from "./logo";
import { localWelcomeStorage } from "@/infrastructure/welcome/storage";
import { assertPDFAssetsOwned } from "@/application/pdf-storage";
import { localPDFStorage } from "@/infrastructure/pdf/local-storage";
import { validateQRURL } from "@/domain/qr-url";
import { requireCustomURL, urlWriteError } from "./url-settings";
import "server-only";
import { isLinkKind } from "@/domain/qr-content";
import { randomUUID } from "node:crypto";
import { requiresDynamic } from "@/domain/qr-properties";
import { hashQRPassword } from "./password";
import { publicOrigin } from "./public-origin";
import { neon } from "@neondatabase/serverless";
import type { QRRepository } from "@/application/qr-library";
import { LibraryError, MAX_FOLDER_DEPTH, type LibraryQuery, type QRDetails, type SavedQR, type QRFolder } from "@/domain/qr-library";
import { folderColumns, folderCapabilityQuery, createFolderQuery } from "./folder-queries";
const db = () => { if (!process.env.DATABASE_URL) throw new LibraryError("unavailable"); return neon(process.env.DATABASE_URL); };
const columns = `id, name, note, tags, folder_id AS "folderId", favorite, config, version, created_at AS "createdAt", updated_at AS "updatedAt"`;
async function ownFolder(owner: string, id: string | null) {
  if (id && !(await db()`SELECT id FROM qr_folders WHERE id=${id} AND owner_id=${owner}`).length) throw new LibraryError("missing");
}
export const qrRepository: QRRepository = {
  async get(owner, id) { const rows = await db().query(`SELECT ${columns} FROM saved_qr WHERE owner_id=$1 AND id=$2`, [owner, id]); return rows[0] as SavedQR ?? null; },
  async list(owner, q: LibraryQuery) {
    const sql = db(), params: unknown[] = [owner];
    let where = 'owner_id=$1';
    function add(clause: string, value: unknown) { params.push(value); where += ' AND ' + clause.replaceAll('?', '$' + params.length); }
    if (q.search) add('(strpos(lower(name),lower(?))>0 OR strpos(lower(note),lower(?))>0 OR EXISTS (SELECT 1 FROM jsonb_array_elements_text(tags) tag WHERE strpos(lower(tag),lower(?))>0))', q.search);
    if (q.kind) add("config->>'kind'=?", q.kind);
    if (q.folder === 'none') where += ' AND folder_id IS NULL';
    else if (q.folder) add('folder_id=?', q.folder);
    if (q.favorite) where += ' AND favorite=true';
    const sort = { newest: 'created_at DESC, id', oldest: 'created_at ASC, id', name: 'name ASC, id' }[q.sort];
    const [items, counts, folders, capability] = await sql.transaction([
      sql.query(`SELECT ${columns} FROM saved_qr WHERE ${where} ORDER BY ${sort} LIMIT 10 OFFSET $${params.length + 1}`, [...params, (q.page - 1) * 10]),
      sql.query(`SELECT count(*)::int AS total FROM saved_qr WHERE ${where}`, params),
      sql.query(`SELECT ${folderColumns} FROM qr_folders WHERE owner_id=$1 ORDER BY name,id LIMIT 50`, [owner]),
      sql.query(folderCapabilityQuery),
    ], { isolationLevel: 'RepeatableRead', readOnly: true });
    return { items: items as SavedQR[], total: counts[0].total as number, folders: folders as QRFolder[], supportsHierarchy: capability[0].supportsHierarchy === true };
  },
  async create(owner, d: QRDetails, password?: string, copyFrom?: string) {
    await ownFolder(owner, d.folderId);
    if(d.config.logo)d={...d,config:{...d.config,logo:await sanitizeSavedLogo(d.config.logo)}};
    await assertPDFAssetsOwned(localPDFStorage,localWelcomeStorage,owner,d.config.pdf);
    const dynamic = !!d.config.pdf || d.config.mode === "dynamic" || !!d.config.properties && requiresDynamic(d.config.properties);
    const custom = d.config.properties?.url?.automatic === false ? d.config.properties.url.slug : undefined;
    if (custom) await requireCustomURL();
    const publicId = custom ?? randomUUID(), id = randomUUID(), origin=publicOrigin();
    if(d.config.properties?.domain && d.config.properties.domain!==origin.host)throw new LibraryError("invalid");
    let passwordHash: string|null=null;
    if(d.config.properties?.passwordEnabled){
      if(password) passwordHash=await hashQRPassword(password);
      else if(copyFrom){const [source]=await db()`SELECT r.password_hash FROM qr_runtime r JOIN saved_qr q ON q.id=r.qr_id WHERE q.owner_id=${owner} AND q.id=${copyFrom}`;passwordHash=source?.password_hash as string|null;}
      if(!passwordHash)throw new LibraryError("invalid");
    }
    const config={...d.config,...(dynamic?{redirect:new URL(`/r/${publicId}`,origin).href}:{})};
    const rows=await db().query(`WITH inserted AS (
      INSERT INTO saved_qr(id,owner_id,name,note,tags,folder_id,favorite,config) SELECT $1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb WHERE (SELECT count(*) FROM saved_qr WHERE owner_id=$2)<1000 RETURNING *
    ), runtime AS (
      INSERT INTO qr_runtime(qr_id,public_id,password_hash) SELECT id,$9,$10 FROM inserted WHERE $11 RETURNING qr_id
    ) SELECT ${columns} FROM inserted`,[id,owner,d.name,d.note,JSON.stringify(d.tags),d.folderId,d.favorite,JSON.stringify(config),publicId,passwordHash,dynamic]).catch(urlWriteError);
    if(!rows[0])throw new LibraryError("limit");return rows[0] as SavedQR;
  },
  async update(owner, id, version, d, password?: string) {
    await ownFolder(owner, d.folderId);
    if(d.config.logo)d={...d,config:{...d.config,logo:await sanitizeSavedLogo(d.config.logo)}};
    await assertPDFAssetsOwned(localPDFStorage,localWelcomeStorage,owner,d.config.pdf);
    const origin=publicOrigin();if(d.config.properties?.domain&&d.config.properties.domain!==origin.host)throw new LibraryError("invalid");
    const [runtime]=await db()`SELECT r.public_id,r.password_hash,q.config FROM qr_runtime r JOIN saved_qr q ON q.id=r.qr_id WHERE q.owner_id=${owner} AND q.id=${id}`;
    if(runtime && !isLinkKind(d.config.kind))throw new LibraryError("invalid");
    // Once issued, keep the same redirect even when all optional controls are turned off.
    const dynamic=!!d.config.pdf || !!runtime || d.config.mode === "dynamic" || !!d.config.properties&&requiresDynamic(d.config.properties);
    const custom = d.config.properties?.url?.automatic === false ? d.config.properties.url.slug : undefined;
    if (runtime && JSON.stringify(validateQRURL(d.config.properties?.url)) !== JSON.stringify(validateQRURL((runtime.config as SavedQR["config"]).properties?.url))) throw new LibraryError("urlLocked");
    if (!runtime && custom) await requireCustomURL();
    const publicId=runtime?.public_id as string || custom || randomUUID();
    const passwordHash=d.config.properties?.passwordEnabled ? password ? await hashQRPassword(password) : runtime?.password_hash as string|null : null;
    if(d.config.properties?.passwordEnabled&&!passwordHash)throw new LibraryError("invalid");
    const config={...d.config,...(dynamic?{redirect:new URL(`/r/${publicId}`,origin).href}:{})};
    const rows=await db().query(`WITH updated AS (
      UPDATE saved_qr SET name=$4,note=$5,tags=$6::jsonb,folder_id=$7,favorite=$8,config=$9::jsonb,version=version+1,updated_at=now() WHERE owner_id=$1 AND id=$2 AND version=$3 RETURNING *
    ), runtime AS (
      INSERT INTO qr_runtime(qr_id,public_id,password_hash) SELECT id,$10,$11 FROM updated WHERE $12
      ON CONFLICT(qr_id) DO UPDATE SET password_hash=EXCLUDED.password_hash RETURNING qr_id
    ) SELECT ${columns} FROM updated`,[owner,id,version,d.name,d.note,JSON.stringify(d.tags),d.folderId,d.favorite,JSON.stringify(config),publicId,passwordHash,dynamic]).catch(urlWriteError);
    if(!rows[0])throw new LibraryError("conflict");return rows[0] as SavedQR;
  },
  async remove(owner, id, version) {
    const rows = await db()`DELETE FROM saved_qr WHERE owner_id=${owner} AND id=${id} AND version=${version} RETURNING id`;
    if (!rows.length) { if (!(await this.get(owner,id))) throw new LibraryError('missing'); throw new LibraryError('conflict'); }
  },
  async listFolders(owner) {
    const sql = db();
    const [folders, capability] = await sql.transaction([
      sql.query(`SELECT ${folderColumns} FROM qr_folders WHERE owner_id=$1 ORDER BY name,id LIMIT 50`, [owner]),
      sql.query(folderCapabilityQuery),
    ], { readOnly: true });
    return { folders: folders as QRFolder[], supportsHierarchy: capability[0].supportsHierarchy === true };
  },
  async createFolder(owner, { name, parentId }) {
    const sql = db();
    if (parentId) {
      const [capability] = await sql.query(folderCapabilityQuery);
      if (!capability.supportsHierarchy) throw new LibraryError('folderSetupRequired');
    }
    const [, result] = await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${owner}, 0))`,
      sql.query(createFolderQuery(!!parentId), [owner, name, parentId, MAX_FOLDER_DEPTH]),
    ], { isolationLevel: 'ReadCommitted' });
    const row = result[0];
    if (!row.folder) throw new LibraryError(row.error as 'missing'|'folderDepth'|'limit');
    return row.folder as QRFolder;
  },
};
