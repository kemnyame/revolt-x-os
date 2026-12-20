/** The profile is read only. Each portal supplies its own authenticated photo endpoint. */
export const personalScript=String.raw`
function personalCard(person,photo){
 var name=[person.firstName||person.first_name,person.lastName||person.last_name].filter(Boolean).join(' ');
 var rows=[['Full name',name],['Student ID',person.admission_no],['Email',person.email],['Phone',person.phone],
   ['Role',String(person.role||'').replace(/_/g,' ')],['School',person.organisationName]];
 return '<section class="personal"><h2 id="personalTitle">My profile</h2>'+
   '<div class="personal-head"><div id="myProfilePreview">'+personalAvatar(name,photo)+'</div><div><strong>'+esc(name)+'</strong>'+
   '<p>Your school manages these details. Contact the school office to correct them.</p></div></div>'+
   '<dl>'+rows.filter(function(pair){return pair[1]}).map(function(pair){return '<div><dt>'+pair[0]+'</dt><dd>'+esc(pair[1])+'</dd></div>'}).join('')+'</dl>'+
   '<label for="myProfilePhoto">Profile picture</label><input type="file" id="myProfilePhoto" accept="image/png,image/jpeg,image/webp" aria-describedby="pictureHelp">'+
   '<small id="pictureHelp">JPG, PNG or WebP up to 5 MB. A square preview will appear before you save.</small>'+
   '<div class="personal-status" role="status"></div><button type="button" class="primary m-btn" id="saveMyProfile" disabled>Save picture</button></section>';
}
function personalAvatar(name,photo){
 return photo?'<img src="'+esc(photo)+'" alt="Profile picture">':esc(name.split(/\s+/).filter(Boolean).slice(0,2).map(function(s){return s.slice(0,1)}).join('').toUpperCase()||'R');
}
function personalPicture(picture){
 var button=E('myProfile')||E('familyProfile');
 if(button&&picture){
   var a=button.querySelector('.personal-icon');
   if(!a){a=document.createElement('span');a.className='personal-icon';button.prepend(a)}
   a.innerHTML=personalAvatar('',picture);
   button.classList.add('has-photo');
 }
}
function wirePersonal(save,done){
 var file=E('myProfilePhoto'),preview=E('myProfilePreview'),button=E('saveMyProfile');
 var output=button.parentElement.querySelector('.personal-status'),selected='',serial=0,original=preview.innerHTML;
 file.onchange=async function(){
   var image=file.files[0],key=++serial;
   button.disabled=true;selected='';output.textContent='';preview.innerHTML=original;
   if(!image)return;
   if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>5000000){
     output.textContent='Please choose a JPG, PNG or WebP picture under 5 MB.';return;
   }
   var link=URL.createObjectURL(image);
   try{
     var img=new Image();img.src=link;await img.decode();
     if(key!==serial||!preview.isConnected)return;
     var size=Math.min(img.naturalWidth,img.naturalHeight),canvas=document.createElement('canvas');
     canvas.width=canvas.height=Math.min(448,size);
     var ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
     ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,canvas.width,canvas.height);
     selected=canvas.toDataURL('image/jpeg',.9);
     preview.innerHTML=personalAvatar('',selected);button.disabled=false;output.textContent='Preview ready';
   }catch(e){if(key===serial)output.textContent='This picture could not be opened. Try another file.'}
   finally{URL.revokeObjectURL(link)}
 };
 button.onclick=async function(){
   if(!selected||button.disabled)return;
   button.disabled=file.disabled=true;output.textContent='Saving picture…';
   try{
     await save({profilePhotoData:selected});
     original=preview.innerHTML;file.value='';selected='';output.textContent='Picture saved.';
     if(done)done(original);
   }catch(err){button.disabled=false;output.textContent=err.message||'Unable to save the picture.'}
   finally{file.disabled=false}
 };
}
function familyProfile(portal,person,school){
 var button=E('familyProfile');
 if(!button||!document.createElement)return;
 var path='/api/'+portal+'/me/photo',photo='';
 raw(path,{silent:true}).then(function(p){photo=p.profilePhotoData;personalPicture(photo)}).catch(function(){});
 button.onclick=function(){
   var dialog=document.createElement('dialog');
   dialog.className='personal-dialog';dialog.setAttribute('aria-labelledby','personalTitle');
   dialog.innerHTML=personalCard(Object.assign({},person,{organisationName:school.school_name}),photo)+'<button class="ghost" type="button">Close</button>';
   document.body.appendChild(dialog);
   dialog.onclose=function(){dialog.remove()};
   dialog.querySelector('.ghost').onclick=function(){dialog.close()};
   wirePersonal(async function(body){
     await raw(path,{method:'PATCH',silent:true,body:JSON.stringify(body)});
     photo=body.profilePhotoData;personalPicture(photo);
   });
   dialog.showModal();
 };
}
`;
export const staffProfileScript=personalScript+String.raw`
async function staffPicture(){
 const p=await raw('/api/me/profile');
 modal(personalCard(p,p.profilePhotoData));
 wirePersonal(async function(body){
   await raw('/api/me/profile',{method:'PATCH',silent:true,body:JSON.stringify(body)});
   personalPicture(body.profilePhotoData);
 });
}
`;
