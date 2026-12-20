import {z} from 'zod';
import type {SchoolDb} from './db.js';
import {isProfileImage} from './profile-photo.js';
import {appearanceOf} from './appearance.js';

// Both sizes come from the same square crop. Only the thumbnail travels with a roster.
function schoolJpeg(limit:number){
  return (value:string)=>{
    if(!value.startsWith('data:image/jpeg;base64,')||!isProfileImage(value))return false;
    const jpeg=Buffer.from(value.slice(23),'base64');
    for(let i=2;i+9<jpeg.length;){
      if(jpeg[i]!==255)return false;
      const marker=jpeg[i+1],size=jpeg.readUInt16BE(i+2);
      if(size<2||i+2+size>jpeg.length||marker===218)return false;
      if(marker===192||marker===194){
        const height=jpeg.readUInt16BE(i+5),width=jpeg.readUInt16BE(i+7);
        return size>=11&&height===width&&height>=32&&height<=limit;
      }
      i+=2+size;
    }
    return false;
  };
}
export const portraitSchema=z.object({
  photo:z.string().max(420000).refine(schoolJpeg(512),'Choose a valid student photo.'),
  thumb:z.string().max(28000).refine(schoolJpeg(96),'Choose a valid thumbnail.')
}).strict();

export async function storePortrait(db:SchoolDb,org:string,studentId:string,images:z.infer<typeof portraitSchema>){
  const result=await db.query(`INSERT INTO student_id_portraits(student_id,organisation_id,image_data,thumbnail)
    SELECT s.id,s.organisation_id,$3,$4 FROM students s WHERE s.id=$1 AND s.organisation_id=$2
    ON CONFLICT(student_id) DO UPDATE SET image_data=EXCLUDED.image_data,
      thumbnail=EXCLUDED.thumbnail,updated_at=now()
    WHERE student_id_portraits.organisation_id=EXCLUDED.organisation_id
    RETURNING student_id`,[studentId,org,images.photo,images.thumb]);
  if(!result.rows.length)throw Object.assign(new Error('Student not found.'),{statusCode:404});
}

const rosterFrom=`FROM students s
  JOIN LATERAL (
    SELECT e.id,e.classroom_id,e.academic_year_id
    FROM enrolments e JOIN academic_years yr ON yr.id=e.academic_year_id AND yr.organisation_id=s.organisation_id
    WHERE e.organisation_id=s.organisation_id AND e.student_id=s.id AND e.status='active'
    ORDER BY (yr.status='active') DESC,yr.start_date DESC,e.enrolled_at DESC,e.id DESC LIMIT 1
  ) ae ON true
  JOIN classrooms c ON c.id=ae.classroom_id AND c.organisation_id=s.organisation_id AND c.academic_year_id=ae.academic_year_id
  JOIN academic_years y ON y.id=ae.academic_year_id
  LEFT JOIN student_id_portraits p ON p.student_id=s.id AND p.organisation_id=s.organisation_id`;
const fields='s.id,s.first_name,s.middle_name,s.last_name,s.admission_no,c.id classroom_id,c.name classroom_name,y.name academic_year';

export async function tagRoster(db:SchoolDb,org:string){
  return (await db.query(`SELECT ${fields},p.student_id IS NOT NULL AS has_photo ${rosterFrom}
    WHERE s.organisation_id=$1 AND s.status='active' ORDER BY s.last_name,s.first_name,s.id`,[org])).rows;
}

export async function tagThumbnails(db:SchoolDb,org:string,ids:string[]){
  return (await db.query(`SELECT s.id,p.thumbnail AS id_thumbnail ${rosterFrom}
    WHERE s.organisation_id=$1 AND s.status='active' AND s.id=ANY($2::uuid[]) AND p.student_id IS NOT NULL`,[org,ids])).rows;
}

// The guardian check is part of the data query so a detached account cannot
// use an old alert to open a card. Only approved print fields leave the server.
export async function readStudentTags(db:SchoolDb,org:string,ids:string[],guardianId:string|null){
  if(!ids.length||ids.length>10||(guardianId!==null&&ids.length!==1))
    throw Object.assign(new Error('Select a valid set of cards.'),{statusCode:400});
  const rows=(await db.query(`SELECT ${fields},p.image_data AS photo ${rosterFrom}
    WHERE s.organisation_id=$1 AND s.id=ANY($2::uuid[]) AND s.status='active'
      AND ($3::uuid IS NULL OR EXISTS(
        SELECT 1 FROM student_guardians sg JOIN guardians g ON g.id=sg.guardian_id
        WHERE sg.student_id=s.id AND g.id=$3 AND g.organisation_id=s.organisation_id))
    ORDER BY array_position($2::uuid[],s.id)`,[org,ids,guardianId])).rows;
  if(rows.length!==ids.length)throw Object.assign(new Error('A card is unavailable. Check the active enrolment and refresh.'),{statusCode:404});
  const school=(await db.query(`SELECT school_name,short_name,logo_image_data,
    settings->'appearance'->>'accent' AS accent FROM school_profiles WHERE organisation_id=$1`,[org])).rows[0];
  if(!school)throw Object.assign(new Error('School profile unavailable.'),{statusCode:404});
  return {school:{...school,accent:appearanceOf({accent:school.accent}).accent},rows};
}
