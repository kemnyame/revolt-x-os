import {choices,applyAppearanceScript} from './appearance.js';

export const appearanceScript=applyAppearanceScript+String.raw`
function editAppearance(prof){
 if(ctx.schoolRole!=='school_admin')return;
 var options=${JSON.stringify(choices)},fields=['font','accent','navigation','spacing','corners'];
 var labels={font:'Typeface',accent:'Accent colour',navigation:'Sidebar',spacing:'Spacing',corners:'Corners'};
 var names={'dm-sans':'DM Sans',system:'System default',manrope:'Manrope',inter:'Inter',georgia:'Georgia',ink:'Dark',light:'Light',square:'Crisp',soft:'Soft',school:'Original green',iris:'Iris',ocean:'Ocean',jade:'Jade',berry:'Berry',slate:'Slate',comfortable:'Comfortable',compact:'Compact'};
 var saved=(prof.settings||{}).appearance||{};
 function choicesFor(key){
   return '<fieldset class="prefs-'+key+'"><legend>'+labels[key]+'</legend><div>'+options[key].map(function(item){
     return '<label data-ui-'+key+'="'+item+'"><input type="radio" name="prefs-'+key+'" value="'+item+'">'+
      (key==='accent'?'<span class="prefs-swatch"></span>':key==='font'?'<span class="prefs-aa">Aa</span>':'')+
      names[item]+'</label>';
   }).join('')+'</div></fieldset>';
 }
 modal('<h2>Appearance</h2><p class="muted">Set the look of '+esc(prof.school_name)+' for staff, students and families.</p>'+
  '<div class="prefs"><div id="prefsForm">'+fields.map(choicesFor).join('')+'</div>'+
  '<div class="prefs-preview" id="prefsPreview"><span>Live preview</span><div class="prefs-paper">'+
  '<aside aria-hidden="true"><i></i><i></i><i></i></aside><section><small>'+esc(prof.school_name)+'</small><strong>School overview</strong>'+
  '<div>Attendance today</div><b>View register</b></section></div>'+
  '<span>Sample student ID</span><div id="prefsCard" class="prefs-card"></div>'+
  '<p>Portals use your saved colour on reload. Reopen an ID card to see it and download a new copy.</p></div></div>'+
  '<div class="prefs-buttons"><button id="prefsReset" class="ghost">Restore defaults</button><button class="primary" id="prefsSave">Save appearance</button></div><div id="prefsStatus" role="alert"></div>');
 var form=E('prefsForm'),preview=E('prefsPreview'),save=E('prefsSave'),status=E('prefsStatus');
 var sample=E('prefsCard'),revision=0;
 async function refreshPreview(){
   var next=value(),seq=++revision;
   applySchoolAppearance(preview,next);
   try{
     var canvas=await idArtwork({school_name:prof.school_name,short_name:prof.short_name,logo_image_data:prof.logo_image_data,accent:next.accent},
       {first_name:'Sample',last_name:'Student',admission_no:'ID-0001',classroom_name:'Basic 1',academic_year:'2026 / 27'},preview);
     if(seq!==revision||!preview.isConnected)return;
     canvas.setAttribute('role','img');
     canvas.setAttribute('aria-label','Sample student ID in '+names[next.accent]);
     sample.replaceChildren(canvas);
   }catch(e){if(seq===revision)sample.textContent='Preview unavailable.'}
 }
 function value(){
   var v={};fields.forEach(function(k){v[k]=form.querySelector('input[name="prefs-'+k+'"]:checked').value});return v;
 }
 function reset(v){
   fields.forEach(function(k){
     var selected=options[k].includes(v[k])?v[k]:options[k][0];
     form.querySelector('input[name="prefs-'+k+'"][value="'+selected+'"]').checked=true;
   });
   refreshPreview();
 }
 form.onchange=refreshPreview;
 E('prefsReset').onclick=function(){reset({})};
 reset(saved);
 save.onclick=async function(){
   save.disabled=true;save.textContent='Saving…';status.textContent='';
   try{
     var result=await raw('/api/school/appearance',{method:'PUT',silent:true,body:JSON.stringify(value())});
     prof.settings=Object.assign({},prof.settings,{appearance:result.appearance});
     ctx.profile.settings=Object.assign({},ctx.profile.settings,{appearance:result.appearance});
     applySchoolAppearance(document.documentElement,result.appearance);
     if(preview.isConnected)close();
     toast('School appearance saved');
   }catch(e){save.disabled=false;save.textContent='Save appearance';status.textContent=e.message}
 };
}
`;
