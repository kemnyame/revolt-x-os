-- Keep private portal avatars separate from official school records and exports.
CREATE TABLE IF NOT EXISTS portal_avatars (
  organisation_id uuid NOT NULL,
  guardian_id uuid UNIQUE REFERENCES guardians(id) ON DELETE CASCADE,
  student_id uuid UNIQUE REFERENCES students(id) ON DELETE CASCADE,
  image_data text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((guardian_id IS NULL) <> (student_id IS NULL))
);
CREATE INDEX IF NOT EXISTS payment_request_intents_idx
  ON payment_intents (payment_request_id,status,created_at DESC)
  WHERE payment_request_id IS NOT NULL;
