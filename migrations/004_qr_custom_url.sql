-- Existing UUID URLs and the unique constraint are preserved.
ALTER TABLE qr_runtime ALTER COLUMN public_id TYPE text USING public_id::text;
-- statement
ALTER TABLE qr_runtime ADD CONSTRAINT qr_runtime_public_id_format
  CHECK (public_id ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$');
-- statement
-- Reserve issued names permanently so a deleted QR cannot be claimed by another account.
CREATE TABLE qr_public_ids (public_id text PRIMARY KEY);
-- statement
INSERT INTO qr_public_ids SELECT public_id FROM qr_runtime;
-- statement
CREATE FUNCTION reserve_qr_public_id() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM qr_runtime WHERE qr_id=NEW.qr_id AND public_id=NEW.public_id) THEN
    INSERT INTO qr_public_ids(public_id) VALUES (NEW.public_id);
  END IF;
  RETURN NEW;
END;
$$;
-- statement
CREATE TRIGGER reserve_qr_public_id BEFORE INSERT ON qr_runtime
  FOR EACH ROW EXECUTE FUNCTION reserve_qr_public_id();
