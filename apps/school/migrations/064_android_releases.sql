-- Only deployment tooling publishes signed Android installers. There is no public upload route.
CREATE TABLE IF NOT EXISTS school_android_releases (
  version_code integer PRIMARY KEY CHECK (version_code > 0),
  version_name text NOT NULL CHECK (version_name ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  apk bytea NOT NULL CHECK (octet_length(apk) BETWEEN 1 AND 33554432),
  sha256_hex text NOT NULL CHECK (sha256_hex = encode(sha256(apk),'hex')),
  published_at timestamptz NOT NULL DEFAULT now()
);
