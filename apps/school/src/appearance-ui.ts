import {choices} from './appearance.js';

export const appearanceScript=String.raw`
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
  '<div>Attendance today</div><b>View register</b></section></div><p>Changes apply when each portal next loads.</p></div></div>'+
  '<div class="prefs-buttons"><button id="prefsReset" class="ghost">Restore defaults</button><button class="primary" id="prefsSave">Save appearance</button></div><div id="prefsStatus" role="alert"></div>');
 var form=E('prefsForm'),preview=E('prefsPreview'),save=E('prefsSave'),status=E('prefsStatus');
 function apply(node,value){fields.forEach(function(k){node.setAttribute('data-ui-'+k,value[k])})}
 function value(){
   var v={};fields.forEach(function(k){v[k]=form.querySelector('input[name="prefs-'+k+'"]:checked').value});return v;
 }
 function reset(v){
   fields.forEach(function(k){
     var selected=options[k].includes(v[k])?v[k]:options[k][0];
     form.querySelector('input[name="prefs-'+k+'"][value="'+selected+'"]').checked=true;
   });
   apply(preview,value());
 }
 form.onchange=function(){apply(preview,value())};
 E('prefsReset').onclick=function(){reset({})};
 reset(saved);
 save.onclick=async function(){
   save.disabled=true;save.textContent='Saving…';status.textContent='';
   try{
     var result=await raw('/api/school/appearance',{method:'PUT',silent:true,body:JSON.stringify(value())});
     prof.settings=Object.assign({},prof.settings,{appearance:result.appearance});
     ctx.profile.settings=Object.assign({},ctx.profile.settings,{appearance:result.appearance});
     apply(document.documentElement,result.appearance);
     if(preview.isConnected)close();
     toast('School appearance saved');
   }catch(e){save.disabled=false;save.textContent='Save appearance';status.textContent=e.message}
 };
}
`;
