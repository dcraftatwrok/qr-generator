CREATE TABLE qr_runtime (
  qr_id uuid PRIMARY KEY REFERENCES saved_qr(id) ON DELETE CASCADE,
  public_id uuid NOT NULL UNIQUE,
  password_hash text,
  scan_count bigint NOT NULL DEFAULT 0 CHECK(scan_count >= 0),
  password_failures integer NOT NULL DEFAULT 0,
  failure_window timestamptz NOT NULL DEFAULT now()
);
