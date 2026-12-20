import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {tagRoster,tagThumbnails,readStudentTags,storePortrait,portraitSchema} from '../dist/student-id.js';
import {idArtScript} from '../dist/id-art.js';
import {cardViewer} from '../dist/id-view.js';
import {schoolAppScript} from '../dist/ui.js';
import {mobileExperienceScript} from '../dist/mobile-experience.js';
import {parentFrontend} from '../dist/parent-ui.js';
import {appearanceOf,choices,schoolPalettes,applyAppearanceScript} from '../dist/appearance.js';
import {schoolTenantDocument} from '../dist/tenant-ui.js';
import {schoolDesignCss} from '../dist/school-design.js';
import {mobileExperienceCss,mobileRoleChoiceFrontend} from '../dist/mobile-experience.js';
import {mobileManifest} from '../dist/mobile-binding.js';

const migration=readFileSync(new URL('../migrations/20261220_student_id_tags.sql',import.meta.url),'utf8');
const server=readFileSync(new URL('../dist/server.js',import.meta.url),'utf8');
const [org,other,student,second,guardian,late,third,year,cls,enrol,wrong]=Array.from({length:11},(_,i)=>'00000000-0000-4000-8000-'+String(i+1).padStart(12,'0'));

test('ID delivery is transactional, restricted to linked guardians, and available on late linking',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
    CREATE TABLE school_profiles(organisation_id uuid PRIMARY KEY,school_name text,short_name text,logo_image_data text,settings jsonb);
    CREATE TABLE students(id uuid PRIMARY KEY,organisation_id uuid,first_name text,middle_name text,last_name text,admission_no text,status text,notes text);
    CREATE TABLE guardians(id uuid PRIMARY KEY,organisation_id uuid);
    CREATE TABLE student_guardians(guardian_id uuid,student_id uuid);
    CREATE TABLE academic_years(id uuid PRIMARY KEY,organisation_id uuid,status text,name text,start_date date);
    CREATE TABLE classrooms(id uuid PRIMARY KEY,organisation_id uuid,academic_year_id uuid,name text);
    CREATE TABLE enrolments(id uuid PRIMARY KEY,organisation_id uuid,student_id uuid,classroom_id uuid,academic_year_id uuid,enrolled_at timestamptz,status text);
    CREATE TABLE guardian_notifications(organisation_id uuid,guardian_id uuid,event_key varchar,subject text,body text,related_type varchar,related_id text);
    INSERT INTO school_profiles VALUES ('${org}','Preparatory School','PS',null,'{"appearance":{"accent":"ocean"},"internal":"private"}'),
      ('${other}','Other School','OS',null,'{"appearance":{"accent":"jade"}}');
    INSERT INTO guardians VALUES ('${guardian}','${org}'),('${late}','${org}'),('${third}','${org}'),('${wrong}','${other}');
    INSERT INTO academic_years VALUES ('${year}','${org}','active','Year','2026-09-01');
    INSERT INTO classrooms VALUES ('${cls}','${org}','${year}','Class A');
    INSERT INTO students VALUES ('${student}','${org}','Sample',null,'Student','D01','active','private'),
      ('${second}','${org}','Second',null,'Student','D02','active','private');
  `);
  await db.exec(migration);
  const inbox=async()=> (await db.query('SELECT * FROM guardian_notifications')).rows;
  await db.exec(`INSERT INTO student_guardians VALUES ('${guardian}','${student}'),('${wrong}','${student}')`);
  assert.deepEqual(await inbox(),[]);
  const enrolSQL=`INSERT INTO enrolments VALUES ('${enrol}','${org}','${student}','${cls}','${year}',now(),'active');`;
  await db.exec('BEGIN;'+enrolSQL+'ROLLBACK;');
  assert.equal((await inbox()).length,0);
  await db.exec(enrolSQL);
  await db.exec(`UPDATE enrolments SET status='active'; INSERT INTO student_guardians VALUES ('${late}','${student}');`);
  const notices=await inbox();
  assert.deepEqual(notices.map(n=>n.guardian_id).sort(),[guardian,late]);
  assert.ok(notices.every(n=>n.related_id===enrol&&n.event_key==='student.id_card_ready'&&!n.body.includes('private')));
  await storePortrait(db,org,student,{photo:'test-image',thumb:'test-thumb'});
  assert.equal((await tagRoster(db,org)).length,1);
  assert.equal((await tagRoster(db,other)).length,0);
  assert.equal((await tagThumbnails(db,org,[student]))[0].id_thumbnail,'test-thumb');
  assert.equal((await tagThumbnails(db,other,[student])).length,0);
  await assert.rejects(storePortrait(db,other,student,{photo:'swap',thumb:'swap'}));
  const result=await readStudentTags(db,org,[student],guardian);
  assert.deepEqual(result.school,{school_name:'Preparatory School',short_name:'PS',logo_image_data:null,accent:'ocean'});
  assert.equal((await readStudentTags(db,org,[student],null)).school.accent,'ocean');
  await db.query("UPDATE school_profiles SET settings=$1::jsonb WHERE organisation_id=$2",['{"appearance":{"accent":"berry"}}',org]);
  assert.equal((await readStudentTags(db,org,[student],guardian)).school.accent,'berry');
  assert.equal((await readStudentTags(db,org,[student],null)).school.accent,'berry');
  await db.query("UPDATE school_profiles SET settings=$1::jsonb WHERE organisation_id=$2",['{"appearance":{"accent":"not-a-palette"}}',org]);
  assert.equal((await readStudentTags(db,org,[student],guardian)).school.accent,'school');
  assert.equal(result.rows[0].photo,'test-image');
  assert.equal(result.rows[0].admission_no,'D01');
  assert.equal(result.rows[0].classroom_name,'Class A');
  assert.ok(!('notes' in result.rows[0]));
  for(const id of [third,wrong])await assert.rejects(readStudentTags(db,org,[student],id));
  await assert.rejects(readStudentTags(db,other,[student],null));
  await assert.rejects(readStudentTags(db,org,[second],null));
  await assert.rejects(readStudentTags(db,org,[student,second],guardian));
  await db.exec(`DELETE FROM student_guardians WHERE guardian_id='${guardian}'`);
  await assert.rejects(readStudentTags(db,org,[student],guardian));
  await db.exec("UPDATE enrolments SET status='completed'");
  await assert.rejects(readStudentTags(db,org,[student],late));
 }finally{await db.close()}
});
test('a card opens from the web and mobile inbox without an external photo URL or profile editing',()=>{
 const ctx={esc:String};runInNewContext(cardViewer,ctx);
 const link=ctx.idAlertLink({id:'alert',card_student_id:student});
 assert.ok(link.includes('data-view-id="'+student+'"'));
 assert.equal(ctx.idAlertLink({id:'fee'}),'');
 assert.ok(ctx.studentBadge({first_name:'Ada',last_name:'Owusu',id_thumbnail:'https://example.com/photo'}).includes('AO'));
 assert.ok(!ctx.studentBadge({id_thumbnail:'https://example.com/photo'}).includes('<img'));
 for(const client of [parentFrontend,mobileExperienceScript]){
   assert.match(client,/idAlertLink\((?:a|message)\)/);
   assert.match(client,/id_available\?idCardButton/);
   assert.doesNotMatch(client,/data-save-id/);
 }
 assert.match(schoolAppScript,/Student ID cards/);
 assert.equal((server.match(/if\s*\(b\.idPortrait\)/g)||[]).length,3);
 assert.match(server,/students\/:id\/id-photo['"][\s\S]{0,170}students\.edit/);
 assert.match(server,/parent\/students\/:id\/id-card['"][\s\S]{0,190}guardianAuth/);
 for(const photo of ['','data:image/svg+xml;base64,AA==','data:image/jpeg;base64,AAAA','https://example.com/img']){
   assert.equal(portraitSchema.safeParse({photo,thumb:photo}).success,false);
 }
 assert.equal(appearanceOf({}).accent,'school');assert.equal(appearanceOf({accent:'iris'}).accent,'iris');
});
test('the issuer’s saved palette follows its portals, installation and ID, independently of any open tab',async()=>{
 const root={},meta={},attrs=node=>({setAttribute:(k,v)=>{node[k]=v}});
 const document={documentElement:attrs(root),querySelector:()=>attrs(meta)};
 const ctx={document};runInNewContext(applyAppearanceScript+idArtScript,ctx);
 const base={shortcuts:[],theme_color:'#000000'};
 for(const accent of choices.accent){
   const settings={appearance:{accent}},school={school_name:'Demo',tenant_slug:'demo',settings};
   const ink=schoolPalettes[accent];
   for(const page of [parentFrontend,mobileRoleChoiceFrontend]){
     const html=schoolTenantDocument(page,school);
     assert.ok(html.includes('data-ui-accent="'+accent+'"'));
     assert.ok(html.includes('<meta name="theme-color" content="'+ink.accent+'">'));
   }
   for(const css of [schoolDesignCss,mobileExperienceCss]){
     assert.ok(css.includes('[data-ui-accent='+accent+']{--accent:'+ink.accent+';--deep:'+ink.deep));
     assert.ok(css.includes(':root[data-ui-accent='+accent+']{--book:'));
   }
   assert.equal(mobileManifest(base,school).theme_color,ink.accent);
   ctx.applySchoolAppearance(document.documentElement,settings.appearance);
   assert.equal(root['data-ui-accent'],accent);assert.equal(meta.content,ink.accent);
   ctx.applySchoolAppearance(document.documentElement,{accent:accent==='berry'?'ocean':'berry'});
   const palette=ctx.idPalette({accent});
   assert.equal(palette.accent,ink.accent);assert.equal(palette.deep,ink.deep);
 }
 for(const accent of [null,undefined,'not-a-palette','__proto__','constructor']){
   assert.equal(ctx.idPalette({accent}).accent,schoolPalettes.school.accent);
 }
 assert.equal(base.theme_color,'#000000');
});
test('print sheets use consistent card dimensions, ten per A4 page, with valid binary offsets',async()=>{
 const ctx={Blob,TextEncoder,Uint8Array};runInNewContext(idArtScript,ctx);
 for(const count of [1,10,11,21]){
  const blob=ctx.idSheet(Array.from({length:count},()=>new Uint8Array([255,216,255,0,255,217])));
  const pdf=Buffer.from(await blob.arrayBuffer()).toString('latin1');
  assert.equal((pdf.match(/\/Type \/Page /g)||[]).length,Math.ceil(count/10));
  assert.equal((pdf.match(/\/Subtype \/Image/g)||[]).length,count);
  assert.match(pdf,/\/MediaBox \[0 0 595\.2756 841\.8898\]/);
  assert.match(pdf,/q 242\.6457 0 0 153\.0709 /);
  const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(xref,xref+4),'xref');
  const offsets=pdf.slice(xref).split('\n').slice(3);
  for(let i=0;i<offsets.length&&offsets[i].endsWith(' n ');i++){
    assert.ok(pdf.slice(Number(offsets[i].slice(0,10))).startsWith((i+1)+' 0 obj\n'));
  }
 }
});
