import {cardViewer} from './id-view.js';
export const idOfficeScript=cardViewer+String.raw`
var idStartingStudent='';
function goToIdCard(id){
 if(!can('students.edit'))return;
 idStartingStudent=id||'';
 if(E('modal')&&!E('modal').classList.contains('hide'))close();
 return page('idcards');
}
function idOfficeButton(id){
 return '<button type="button" class="mini" data-issue-id="'+esc(id)+'">ID card</button>';
}
document.addEventListener('click',function(event){
 var button=event.target&&event.target.closest&&event.target.closest('[data-issue-id]');
 if(button&&button.dataset&&button.dataset.issueId)goToIdCard(button.dataset.issueId);
});
function idPicker(s){
 return '<div class="id-picker">'+studentBadge(s||{})+'<label>Student ID photo'+(s?'':' (optional)')+
 '<input class="id-upload" type="file" accept="image/jpeg,image/png,image/webp"><small role="status">Choose a front-facing photo up to 5 MB. The centre square will be used.</small></label></div>';
}
async function idReadPicture(picker){
 var input=picker.querySelector('.id-upload'),file=input.files[0];
 if(!file)return undefined;
 if(file.size>5000000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP picture up to 5 MB.');
 var link=URL.createObjectURL(file),photo=new Image();
 try{
   photo.src=link;await photo.decode();
   var w=photo.naturalWidth,h=photo.naturalHeight,size=Math.min(w,h);
   if(size<32)throw Error('Choose a larger photo.');
   function cropped(max,quality){
     var c=document.createElement('canvas'),n=Math.min(max,size);c.width=c.height=n;
     var context=c.getContext('2d');context.imageSmoothingQuality='high';context.fillStyle='#fff';context.fillRect(0,0,n,n);
     context.drawImage(photo,(w-size)/2,(h-size)/2,size,size,0,0,n,n);
     return c.toDataURL('image/jpeg',quality);
   }
   var large=cropped(512,.91);
   if(large.length>420000)large=cropped(512,.78);
   return {photo:large,thumb:cropped(96,.84)};
 }finally{URL.revokeObjectURL(link)}
}
function watchIdPicture(input){
 var box=input.closest('.id-picker'),avatar=box.querySelector('.id-face'),caption=box.querySelector('small');
 var first=avatar.innerHTML,description=caption.textContent,revision=0;
 input.onchange=async function(){
   var seq=++revision;avatar.innerHTML=first;caption.textContent=description;
   try{
     var result=await idReadPicture(box);
     if(!result||seq!==revision)return;
     avatar.innerHTML='<img alt="Student ID photo preview" src="'+result.thumb+'">';
     caption.textContent='Preview ready. Save to use this photo on the ID card.';
   }catch(err){if(seq===revision)caption.textContent=err.message}
 };
}
async function idFormPicture(root){
 var input=root.querySelector('.id-picker');
 return input?await idReadPicture(input):undefined;
}
async function idLoad(ids){
 return raw('/api/students/id-cards?ids='+encodeURIComponent(ids.join(',')),{silent:true});
}
async function showIdOffice(){
 var first=idStartingStudent;idStartingStudent='';
 var data=await raw('/api/students/id-cards'),roster=data.students;
 if(current!=='idcards')return;
 var classes=new Map();roster.forEach(function(r){classes.set(r.classroom_id,r.classroom_name+' · '+r.academic_year)});
 E('content').innerHTML='<div class="section"><div><h1>Student ID cards</h1><p class="muted">Enrolment sends an ID card to each linked parent’s inbox. Saved photos appear on the card when it is next opened.</p></div><button id="idReturn" class="ghost">Students</button></div>'+
 '<div class="id-studio"><section class="panel"><div class="id-filters"><label>Class<select id="idClass"><option value="">All classes</option>'+
 Array.from(classes.entries()).sort(function(a,b){return a[1].localeCompare(b[1],undefined,{numeric:true})}).map(function(entry){return '<option value="'+esc(entry[0])+'">'+esc(entry[1])+'</option>'}).join('')+
 '</select></label><label>Find a student<input id="idSearch" type="search" placeholder="Name or student ID"></label></div>'+
 '<div class="id-tools"><button class="id-main" type="button" id="idBatch" disabled>Download class PDF</button><small id="idCount" role="status"></small></div>'+
 '<div class="id-list" id="idList" aria-label="Enrolled students"></div><button id="idMore" type="button" class="ghost" hidden>Show more</button></section>'+
 '<section class="panel id-stage" id="idStage" aria-live="polite"></section></div>';
 E('idReturn').onclick=function(){page('students')};
 var list=E('idList'),stage=E('idStage'),select=E('idClass'),search=E('idSearch'),batch=E('idBatch'),count=E('idCount'),more=E('idMore');
 var selected='',shown=[],limit=60,revision=0,busy=false;
 function refreshCount(){
   var missing=shown.filter(function(r){return !r.has_photo}).length;
   batch.disabled=busy||!select.value||!shown.length;
   batch.textContent=search.value.trim()?'Download matching IDs':'Download class PDF';
   count.textContent=shown.length+' enrolled · '+missing+' without photos. '+(select.value?'10 cards per A4 page.':'Select a class to print a sheet.');
 }
 function draw(){
   list.innerHTML=shown.slice(0,limit).map(function(s){
     return '<button data-id-select="'+esc(s.id)+'" type="button" aria-pressed="'+(s.id===selected)+'">'+studentBadge(s)+
     '<span><b>'+esc(idFullName(s))+'</b><small>'+esc(s.admission_no)+' · '+esc(s.classroom_name)+'</small></span><em>'+(s.has_photo?'':'No photo')+'</em></button>';
   }).join('')||'<p class="muted">No enrolled students match.</p>';
   more.hidden=shown.length<=limit;refreshCount();
   var visible=shown.slice(0,limit),needed=visible.filter(function(s){return s.has_photo&&!s.id_thumbnail});
   var cells=list.querySelectorAll('[data-id-select]');
   // Load thumbnails for the visible list in bounded batches, never full-size photos for the whole school.
   (async function(){
     for(var i=0;i<needed.length;i+=60){
       if(!cells.length||!cells[0].isConnected)return;
       var ids=needed.slice(i,i+60).map(function(s){return s.id});
       var payload=await raw('/api/students/id-cards?thumbs='+encodeURIComponent(ids.join(',')),{silent:true});
       if(!cells[0].isConnected)return;
       payload.students.forEach(function(row){
         var index=visible.findIndex(function(s){return s.id===row.id});
         if(index<0)return;
         visible[index].id_thumbnail=row.id_thumbnail;
         cells[index].querySelector('.id-face').outerHTML=studentBadge(row);
       });
     }
   })().catch(function(){count.textContent='Some photos could not load. Reopen this page to retry.'});

 }
 async function pick(id){
   var seq=++revision;selected=id;
   list.querySelectorAll('[data-id-select]').forEach(function(btn){btn.setAttribute('aria-pressed',String(btn.dataset.idSelect===id))});
   if(!id){stage.textContent='Choose an enrolled student to preview their ID card.';return}
   stage.textContent='Preparing card…';
   try{
     var result=await idLoad([id]);if(seq!==revision||!stage.isConnected)return;
     var s=result.rows[0],r=roster.find(function(x){return x.id===id});
     s.id_thumbnail=s.photo;r.has_photo=!!s.photo;
     stage.innerHTML='<h2>Card preview</h2><div class="id-view"></div>'+idPicker(s)+
       '<div class="id-tools"><button type="button" class="id-main" disabled data-save-id>Save photo</button><small role="status"></small></div>';
     var view=stage.querySelector('.id-view'),input=stage.querySelector('.id-upload'),save=stage.querySelector('[data-save-id]'),status=stage.querySelector('.id-tools small');
     watchIdPicture(input);
     input.addEventListener('change',function(){save.disabled=!input.files[0];status.textContent=''});
     save.onclick=async function(){
       input.disabled=save.disabled=true;status.textContent='Saving…';
       try{
         var body=await idReadPicture(input.closest('.id-picker'));
         if(!body)throw Error('Choose a picture to save.');
         await raw('/api/students/'+encodeURIComponent(id)+'/id-photo',{method:'PUT',silent:true,body:JSON.stringify(body)});
         r.has_photo=true;r.id_thumbnail=body.thumb;
         if(seq!==revision||!stage.isConnected)return;
         s.photo=body.photo;input.value='';draw();
         input.closest('.id-picker').querySelector('small').textContent='The saved photo appears on the ID card and profile.';
         watchIdPicture(input);await idPreview(view,result.school,s);
         status.textContent='Photo saved.';
       }catch(e){status.textContent=e.message;save.disabled=false}finally{input.disabled=false}
     };
     await idPreview(view,result.school,s);
   }catch(err){if(seq===revision)stage.textContent=err.message}
 }
 function filter(){
   var q=search.value.toLocaleLowerCase().trim().split(/\s+/);
   shown=roster.filter(function(s){
     var haystack=(idFullName(s)+' '+s.admission_no).toLocaleLowerCase();
     return (!select.value||select.value===s.classroom_id)&&q.every(function(word){return haystack.includes(word)});
   });
   limit=60;
   var next=shown.find(function(r){return r.id===selected})||shown[0];
   var nextId=next?next.id:'';
   var changed=nextId!==selected||!stage.childElementCount;
   selected=nextId;draw();if(changed)pick(selected);
 }
 list.onclick=function(e){
   var b=e.target.closest('[data-id-select]');
   if(b){pick(b.dataset.idSelect);if(window.innerWidth<=980)stage.scrollIntoView({block:'start'})}
 };
 select.onchange=filter;
 search.oninput=function(){clearTimeout(search.timer);batch.disabled=true;search.timer=setTimeout(filter,220)};
 more.onclick=function(){limit+=60;draw()};
 batch.onclick=async function(){
   if(busy||!shown.length||!select.value)return;
   var group=shown.slice(),classId=select.value,filename='Student-IDs-'+classes.get(classId)+'.pdf';
   busy=batch.disabled=select.disabled=search.disabled=true;
   var message='';
   try{
     var images=[],printSchool;
     for(var start=0;start<group.length;start+=10){
       if(!list.isConnected)return;
       var part=group.slice(start,start+10);
       var result=await idLoad(part.map(function(r){return r.id}));
       // Keep one school header and colour for the entire print run.
       if(!printSchool)printSchool=result.school;
       for(var s of result.rows){
         if(!list.isConnected)return;
         if(s.classroom_id!==classId)throw Error('Class enrolment changed. Refresh the page and try again.');
         count.textContent='Preparing card '+(images.length+1)+' of '+group.length+'…';
         var card=await idArtwork(printSchool,s);
         images.push(idJpeg(card));card.width=card.height=1;
       }
     }
     if(list.isConnected)idDownload(idSheet(images),filename);
   }catch(err){message=err.message}finally{
     busy=select.disabled=search.disabled=false;refreshCount();if(message)count.textContent=message;
   }
 };
 if(first&&roster.some(function(s){return s.id===first})){
   selected=first;search.value=roster.find(function(s){return s.id===first}).admission_no;
 }
 filter();
}
`;
