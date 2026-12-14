// to_jsonb keeps flat folders usable during a rolling schema update.
export const folderColumns = `id, name, to_jsonb(qr_folders)->>'parent_id' AS "parentId"`;
export const folderCapabilityQuery = `SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='qr_folders' AND column_name='parent_id') AS "supportsHierarchy"`;

// Parameters: owner, normalized name, parent ID (or null), max depth.
// Execute after an owner-scoped advisory lock in a separate statement of a
// Read Committed transaction, so concurrent creates cannot exceed the limit.
export function createFolderQuery(nested: boolean) {
  const ancestors = nested ? `ancestors AS (
    SELECT id,parent_id,1 AS depth FROM qr_folders WHERE owner_id=$1 AND id=$3::uuid
    UNION ALL SELECT f.id,f.parent_id,a.depth+1 FROM qr_folders f JOIN ancestors a ON f.id=a.parent_id WHERE f.owner_id=$1 AND a.depth<$4
  ),` : '';
  return `WITH RECURSIVE ${ancestors} existing AS (
    SELECT ${folderColumns} FROM qr_folders WHERE owner_id=$1 AND name=$2 AND (to_jsonb(qr_folders)->>'parent_id') IS NOT DISTINCT FROM $3::text
  ), inserted AS (
    INSERT INTO qr_folders(owner_id,name${nested ? ',parent_id' : ''})
    SELECT $1,$2${nested ? ',$3::uuid' : ''} WHERE NOT EXISTS(SELECT 1 FROM existing)
      AND (SELECT count(*) FROM qr_folders WHERE owner_id=$1)<50
      ${nested ? 'AND EXISTS(SELECT 1 FROM ancestors) AND (SELECT max(depth) FROM ancestors)<$4' : 'AND $4::int>0'}
    ON CONFLICT DO NOTHING RETURNING ${folderColumns}
  ) SELECT (SELECT row_to_json(f) FROM (SELECT * FROM existing UNION ALL SELECT * FROM inserted) f LIMIT 1) AS folder,
    ${nested ? "CASE WHEN NOT EXISTS(SELECT 1 FROM ancestors) THEN 'missing' WHEN (SELECT max(depth) FROM ancestors)>=$4 THEN 'folderDepth' ELSE 'limit' END" : "'limit'"} AS error`;
}
