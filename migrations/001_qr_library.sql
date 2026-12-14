CREATE TABLE qr_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL,
  name varchar(80) NOT NULL CHECK (length(trim(name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, owner_id), UNIQUE (owner_id, name)
);
-- statement
CREATE TABLE saved_qr (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL,
  name varchar(120) NOT NULL CHECK (length(trim(name)) > 0),
  note varchar(2000) NOT NULL DEFAULT '', tags jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(tags) = 'array'),
  folder_id uuid, favorite boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL CHECK (jsonb_typeof(config) = 'object'),
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (folder_id, owner_id) REFERENCES qr_folders (id, owner_id)
);
-- statement
CREATE INDEX saved_qr_owner_created ON saved_qr(owner_id, created_at DESC, id);
-- statement
CREATE INDEX saved_qr_owner_folder ON saved_qr(owner_id, folder_id);
