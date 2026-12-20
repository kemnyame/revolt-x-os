import {schoolPalettes} from './appearance.js';

/** Shared by the staff and guardian portals. No external image requests or stored card copies. */
export const studentBadgeScript=String.raw`
function idFullName(s){return [s.first_name,s.middle_name,s.last_name].filter(Boolean).join(' ')}
function idMonogram(s){return ((s.first_name||'').charAt(0)+(s.last_name||'').charAt(0)).toUpperCase()||'–'}
function studentBadge(s){
 var thumb=s.id_thumbnail;
 return '<span class="id-face" aria-hidden="true">'+(thumb&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(thumb)?
   '<img loading="lazy" alt="" src="'+esc(thumb)+'">':esc(idMonogram(s)))+'</span>';
}
function studentLabel(s,label){return '<span class="id-person">'+studentBadge(s)+'<b>'+esc(label||idFullName(s))+'</b></span>'}
`;

export const idArtScript=studentBadgeScript+String.raw`
function idPalette(school){
 var palettes=${JSON.stringify(schoolPalettes)};
 return Object.prototype.hasOwnProperty.call(palettes,school.accent)?palettes[school.accent]:palettes.school;
}
async function idImage(data){
 if(!data||!/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/]+=*$/i.test(data))return null;
 var img=new Image();img.src=data;
 try{await img.decode();return img}catch(e){return null}
}
async function idArtwork(school,s,styleSource){
 var image=await Promise.all([idImage(school.logo_image_data),idImage(s.photo)]);
 if(s.photo&&!image[1])throw Error('This photo could not be displayed. Ask the school to update it.');
 var canvas=document.createElement('canvas');canvas.width=1011;canvas.height=638;
 var g=canvas.getContext('2d'),css=getComputedStyle(styleSource||document.documentElement);
 // An ID can be opened from an old notification or an already-open tab.
 var palette=idPalette(school),accent=palette.accent,deep=palette.deep,ink='#142237';
 var family=css.getPropertyValue('--font').trim()||'sans-serif';
 if(document.fonts&&document.fonts.load)await Promise.all([400,700].map(function(w){return document.fonts.load(w+' 36px '+family).catch(function(){})}));
 function disc(x,y,r,color){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill()}
 function rule(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function type(size,weight){g.font=(weight||700)+' '+size+'px '+family}
 function write(t,x,y,width,size,color,weight,align){
   type(size,weight);g.fillStyle=color;g.textAlign=align||'left';g.textBaseline='middle';
   g.fillText(t,x,y,width)
 }
 // Fit full names without truncating identifiers or dropping surnames.
 function fitted(t,x,y,width,height,size,color){
   var value=String(t||'').trim(),lines;
   for(;size>=24;size-=2){
     type(size);lines=[''];
     value.split(/\s+/).forEach(function(w){
       var i=lines.length-1,next=(lines[i]+' '+w).trim();
       if(lines[i]&&g.measureText(next).width>width)lines.push(w);else lines[i]=next;
     });
     if(lines.length*size*1.08<=height&&lines.every(function(l){return g.measureText(l).width<width*1.1}))break;
   }
   var distance=Math.min(height/lines.length,size*1.08);
   lines.forEach(function(l,i){write(l,x,y+(i-(lines.length-1)/2)*distance,width,Math.min(size,distance),color)});
 }
 function insert(img,x,y,size,crop){
   var scale=size/(crop?Math.min(img.width,img.height):Math.max(img.width,img.height));
   g.save();g.beginPath();g.arc(x,y,size/2,0,Math.PI*2);g.clip();
   g.drawImage(img,x-img.width*scale/2,y-img.height*scale/2,img.width*scale,img.height*scale);
   g.restore();
 }
 var grad=g.createLinearGradient(0,0,1011,160);grad.addColorStop(0,deep);grad.addColorStop(1,accent);
 rule(0,0,1011,638,'#fff');rule(0,0,1011,158,grad);
 g.save();g.beginPath();g.rect(0,0,1011,158);g.clip();
 for(var n=0;n<14;n++){g.beginPath();g.lineWidth=2;g.strokeStyle='#ffffff24';g.arc(1000,240,123+n*10,0,Math.PI*2);g.stroke()}
 g.restore();
 disc(85,79,54,'#ffffff');
 if(image[0])insert(image[0],85,79,86,false);
 else {
   var schoolLabel=(school.short_name||school.school_name||'S').trim();
   var initials=schoolLabel.length<=4?schoolLabel:schoolLabel.split(/\s+/).map(function(w){return w[0]}).join('').slice(0,3);
   write(initials.toUpperCase(),85,82,82,36,deep,700,'center')
 }
 fitted(school.school_name,164,81,788,122,50,'#fff');
 rule(0,158,1011,7,accent);
 g.save();g.globalAlpha=.07;disc(185,347,151,accent);g.restore();
 disc(185,347,142,'white');disc(185,347,135,'#eef2f5');
 if(image[1])insert(image[1],185,347,270,true);else write(idMonogram(s),185,351,218,91,deep,700,'center');
 write('STUDENT',185,552,260,30,deep,700,'center');
 rule(368,228,2,315,'#dce1ea');
 fitted(idFullName(s),407,256,558,136,52,ink);
 write('STUDENT ID',407,364,560,24,deep);
 if(String(s.admission_no).length>27){
   var part=Math.ceil(s.admission_no.length/2);
   write(s.admission_no.slice(0,part),407,402,560,28,ink);write(s.admission_no.slice(part),407,434,560,28,ink);
 }else write(s.admission_no,407,416,561,46,ink);
 rule(407,461,560,2,'#dce1ea');
 write('CLASS',407,502,270,22,deep);write('ACADEMIC YEAR',711,502,257,22,deep);
 write(s.classroom_name,407,550,272,34,ink);write(s.academic_year,711,550,252,34,ink);
 rule(0,606,1011,32,grad);
 g.strokeStyle='#c9d1db';g.lineWidth=2;g.strokeRect(1,1,1009,636);
 return canvas;
}
function idJpeg(canvas){
 var raw=atob(canvas.toDataURL('image/jpeg',.97).split(',')[1]),bytes=new Uint8Array(raw.length);
 for(var i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
// A4 portrait, 85.60 × 54 mm cards. Every placed JPEG is the same rendering as the preview.
// Binary streams are kept as bytes. Only ASCII metadata is used for PDF objects and offsets.
function idSheet(images){
 if(!images.length)throw Error('Select at least one student.');
 var encoder=new TextEncoder(),chunks=[],offsets=[0],len=0,pages=Math.ceil(images.length/10);
 function push(data){var bytes=typeof data==='string'?encoder.encode(data):data;chunks.push(bytes);len+=bytes.byteLength}
 function start(){offsets.push(len);push((offsets.length-1)+' 0 obj\n')}
 function end(){push('\nendobj\n')}
 function mm(n){return (n*72/25.4).toFixed(4)}
 function objStream(props,bytes){start();push('<< '+props+' /Length '+bytes.byteLength+' >>\nstream\n');push(bytes);push('\nendstream');end()}
 push('%PDF-1.4\n%');push(new Uint8Array([226,227,207,211,10]));
 start();push('<< /Type /Catalog /Pages 2 0 R >>');end();
 start();push('<< /Type /Pages /Count '+pages+' /Kids ['+Array.from({length:pages},function(_,i){return (3+12*i)+' 0 R'}).join(' ')+'] >>');end();
 for(var p=0;p<pages;p++){
   var rows=images.slice(p*10,p*10+10),pageID=offsets.length,content='0.50 G 0.35 w\n',resources='';
   rows.forEach(function(bytes,i){
     var x=17.4+(i%2)*89.6,y=297-9.5-54-Math.floor(i/2)*56;
     resources+='/T'+i+' '+(pageID+2+i)+' 0 R ';
     content+='q '+mm(85.6)+' 0 0 '+mm(54)+' '+mm(x)+' '+mm(y)+' cm /T'+i+' Do Q\n';
     [x,x+85.6].forEach(function(a){
       [y,y+54].forEach(function(b){
         var sx=a===x?-1:1,sy=b===y?-1:1;
         content+=mm(a+sx*1.7)+' '+mm(b)+' m '+mm(a)+' '+mm(b)+' l '+mm(a)+' '+mm(b+sy*.9)+' l S\n';
       });
     });
   });
   start();push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+mm(210)+' '+mm(297)+'] /Resources << /XObject << '+resources+'>> >> /Contents '+(pageID+1)+' 0 R >>');end();
   objStream('',encoder.encode(content));
   rows.forEach(function(bytes){objStream('/Type /XObject /Subtype /Image /Width 1011 /Height 638 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',bytes)});
 }
 var xref=len;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 offsets.slice(1).forEach(function(offset){push(String(offset).padStart(10,'0')+' 00000 n \n')});
 push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'});
}
function idDownload(blob,filename){
 if(!blob)throw Error('Download unavailable. Please try again.');
 var link=document.createElement('a');link.download=filename.replace(/[^a-z0-9_.-]/gi,'-');
 var url=URL.createObjectURL(blob);link.href=url;document.body.appendChild(link);link.click();link.remove();
 setTimeout(function(){URL.revokeObjectURL(url)},60000);
}
`;
