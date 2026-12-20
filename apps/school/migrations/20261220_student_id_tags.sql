-- Official pictures stay out of SELECT s.* and personal avatar updates.
CREATE TABLE IF NOT EXISTS student_id_portraits (
  student_id uuid PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  organisation_id uuid NOT NULL,
  image_data text NOT NULL CHECK (length(image_data)<=420000),
  thumbnail text NOT NULL CHECK (length(thumbnail)<=28000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Issue one private inbox item per linked guardian and active enrolment.
-- Both insert orders occur (onboarding and adding a guardian afterwards).
CREATE UNIQUE INDEX IF NOT EXISTS guardian_id_card_delivery
  ON guardian_notifications (organisation_id,guardian_id,related_id)
  WHERE event_key='student.id_card_ready';

CREATE OR REPLACE FUNCTION school_issue_student_id_notice() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
DECLARE
  linked uuid;
  enrolled uuid;
BEGIN
  IF TG_TABLE_NAME='enrolments' THEN
    IF NEW.status<>'active' THEN RETURN NEW; END IF;
    enrolled:=NEW.id;
  ELSE
    linked:=NEW.guardian_id;
  END IF;
  INSERT INTO guardian_notifications(organisation_id,guardian_id,event_key,subject,body,related_type,related_id)
  SELECT s.organisation_id,g.id,'student.id_card_ready','Student ID card ready',
    concat_ws(' ',s.first_name,s.last_name)||' is enrolled. Open the student ID card to save a picture or print a PDF.',
    'student_id_card',e.id::text
  FROM students s
  JOIN enrolments e ON e.student_id=s.id AND e.organisation_id=s.organisation_id
  JOIN student_guardians sg ON sg.student_id=s.id
  JOIN guardians g ON g.id=sg.guardian_id AND g.organisation_id=s.organisation_id
  WHERE s.id=NEW.student_id AND s.status='active' AND e.status='active'
    AND (enrolled IS NULL OR e.id=enrolled) AND (linked IS NULL OR g.id=linked)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER student_id_on_enrolment
AFTER INSERT OR UPDATE OF status,classroom_id ON enrolments
FOR EACH ROW EXECUTE FUNCTION school_issue_student_id_notice();

CREATE OR REPLACE TRIGGER student_id_on_guardian_link
AFTER INSERT OR UPDATE OF guardian_id,student_id ON student_guardians
FOR EACH ROW EXECUTE FUNCTION school_issue_student_id_notice();
