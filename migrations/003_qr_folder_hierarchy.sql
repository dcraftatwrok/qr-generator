ALTER TABLE qr_folders ADD COLUMN parent_id uuid;
-- statement
ALTER TABLE qr_folders ADD CONSTRAINT qr_folders_parent_owner_fk FOREIGN KEY (parent_id, owner_id) REFERENCES qr_folders(id, owner_id);
-- statement
ALTER TABLE qr_folders ADD CONSTRAINT qr_folders_not_self_parent CHECK (parent_id IS NULL OR parent_id <> id);
-- statement
CREATE UNIQUE INDEX qr_folders_root_name ON qr_folders(owner_id, name) WHERE parent_id IS NULL;
-- statement
CREATE UNIQUE INDEX qr_folders_child_name ON qr_folders(owner_id, parent_id, name) WHERE parent_id IS NOT NULL;
-- statement
ALTER TABLE qr_folders DROP CONSTRAINT qr_folders_owner_id_name_key;
