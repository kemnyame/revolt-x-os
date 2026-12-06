-- Daily workbooks are reporting snapshots. They are independent of posted receipts and the general ledger.
CREATE TABLE IF NOT EXISTS school_daily_returns (
  organisation_id uuid NOT NULL REFERENCES school_profiles(organisation_id),
  report_date date NOT NULL,
  file_digest text NOT NULL,
  summary jsonb NOT NULL,
  report jsonb NOT NULL,
  imported_by uuid NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organisation_id, report_date)
);
